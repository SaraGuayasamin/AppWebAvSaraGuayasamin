// Cliente del chat (módulo ES): login con Firebase Authentication + WebSocket con JWT
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    GoogleAuthProvider,
    signInWithPopup,
    signOut
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const MAX_MESSAGE_LENGTH = 500;
const MAX_USERNAME_LENGTH = 20;
const RECONNECT_DELAY = 3000;
const TYPING_IDLE = 2000;
const TYPING_EXPIRE = 5000;
const AUTH_CLOSE_CODE = 4001; // el servidor cierra con este código si el JWT no es válido

const $ = (id) => document.getElementById(id);
const el = {
    loadingScreen: $('loadingScreen'),
    loadingText: $('loadingText'),
    authScreen: $('authScreen'),
    authForm: $('authForm'),
    tabs: document.querySelectorAll('.tab'),
    nameField: $('nameField'),
    displayNameInput: $('displayNameInput'),
    emailInput: $('emailInput'),
    passwordInput: $('passwordInput'),
    authError: $('authError'),
    authSubmit: $('authSubmit'),
    googleBtn: $('googleBtn'),
    chatScreen: $('chatScreen'),
    messages: $('messages'),
    typing: $('typingIndicator'),
    form: $('messageForm'),
    input: $('messageInput'),
    sendBtn: $('sendBtn'),
    hint: $('composerHint'),
    counter: $('charCounter'),
    meta: $('topbarMeta'),
    status: $('status'),
    statusText: $('statusText'),
    userCount: $('userCount'),
    currentUser: $('currentUser'),
    themeToggle: $('themeToggle'),
    logoutBtn: $('logoutBtn')
};

let auth = null;
let user = null;            // usuario de Firebase
let ws = null;
let generation = 0;         // invalida conexiones/intentos antiguos
let hasJoinedBefore = false;
let reconnectTimer = null;
let typingTimer = null;
let isTyping = false;
let authMode = 'login';
let registering = false;
const typers = new Map();
const renderedIds = new Set();

// ===================== Almacenamiento seguro =====================
const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* sin almacenamiento */ } }
};

// ===================== Modo claro / oscuro =====================
function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function updateThemeButton() {
    const next = currentTheme() === 'dark' ? 'claro' : 'oscuro';
    el.themeToggle.setAttribute('aria-label', `Activar modo ${next}`);
    el.themeToggle.title = `Activar modo ${next}`;
}

el.themeToggle.addEventListener('click', () => {
    const theme = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    store.set('chat-theme', theme);
    updateThemeButton();
});

// ===================== Pantallas =====================
function showScreen(name) {
    el.loadingScreen.hidden = name !== 'loading';
    el.authScreen.hidden = name !== 'auth';
    el.chatScreen.hidden = name !== 'chat';
    const inChat = name === 'chat';
    el.meta.hidden = !inChat;
    el.logoutBtn.hidden = !inChat;
    el.currentUser.hidden = !inChat;
}

// ===================== Login con Firebase =====================
const AUTH_ERRORS = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/user-not-found': 'No existe una cuenta con ese correo.',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/missing-password': 'Ingresa tu contraseña.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
    'auth/popup-closed-by-user': 'Se cerró la ventana de Google antes de terminar.',
    'auth/cancelled-popup-request': 'Se cerró la ventana de Google antes de terminar.',
    'auth/popup-blocked': 'El navegador bloqueó la ventana emergente de Google.',
    'auth/operation-not-allowed': 'Este método de inicio de sesión no está habilitado en Firebase.',
    'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase Authentication.',
    'auth/network-request-failed': 'Sin conexión con Firebase. Revisa tu internet.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'La API key de Firebase del archivo .env no es válida.'
};

function authErrorText(error) {
    return AUTH_ERRORS[error.code] || `No se pudo iniciar sesión (${error.code || error.message}).`;
}

function setAuthMode(mode) {
    authMode = mode;
    el.tabs.forEach((tab) => {
        const active = tab.dataset.mode === mode;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
    });
    el.nameField.hidden = mode !== 'register';
    el.authSubmit.textContent = mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión';
    el.passwordInput.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    el.authError.textContent = '';
}

function setAuthBusy(busy) {
    el.authSubmit.disabled = busy;
    el.googleBtn.disabled = busy;
}

el.tabs.forEach((tab) => tab.addEventListener('click', () => setAuthMode(tab.dataset.mode)));

el.authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = el.emailInput.value.trim();
    const password = el.passwordInput.value;
    const displayName = el.displayNameInput.value.trim();

    if (authMode === 'register') {
        if (!displayName) return void (el.authError.textContent = 'Ingresa tu nombre.');
        if (displayName.length > MAX_USERNAME_LENGTH) {
            return void (el.authError.textContent = `El nombre no puede superar ${MAX_USERNAME_LENGTH} caracteres.`);
        }
    }
    if (!email) return void (el.authError.textContent = 'Ingresa tu correo.');
    if (!password) return void (el.authError.textContent = 'Ingresa tu contraseña.');

    el.authError.textContent = '';
    setAuthBusy(true);
    try {
        if (authMode === 'register') {
            registering = true;
            const cred = await createUserWithEmailAndPassword(auth, email, password);
            await updateProfile(cred.user, { displayName });
            await cred.user.getIdToken(true); // refresca el token para que incluya el nombre
            registering = false;
            startChat(cred.user);
        } else {
            await signInWithEmailAndPassword(auth, email, password);
        }
        el.passwordInput.value = '';
    } catch (error) {
        registering = false;
        el.authError.textContent = authErrorText(error);
    } finally {
        setAuthBusy(false);
    }
});

el.googleBtn.addEventListener('click', async () => {
    el.authError.textContent = '';
    setAuthBusy(true);
    try {
        await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
        el.authError.textContent = authErrorText(error);
    } finally {
        setAuthBusy(false);
    }
});

el.logoutBtn.addEventListener('click', () => {
    disconnect();
    signOut(auth);
});

// ===================== Indicador de estado =====================
const STATUS_TEXT = {
    connecting: 'Conectando…',
    connected: 'Conectado',
    disconnected: 'Desconectado',
    reconnecting: 'Reconectando…'
};

function setStatus(state) {
    el.status.dataset.state = state;
    el.statusText.textContent = STATUS_TEXT[state];
    el.sendBtn.disabled = state !== 'connected';
}

// ===================== Sesión: Firebase ID token -> JWT del chat =====================
async function getSessionToken() {
    const idToken = await user.getIdToken();
    const response = await fetch('/api/session', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` }
    });
    if (response.status === 401) {
        const error = new Error('Sesión rechazada por el servidor');
        error.authFailed = true;
        throw error;
    }
    if (!response.ok) throw new Error(`Error ${response.status} al crear la sesión`);
    return (await response.json()).token;
}

// ===================== Conexión WebSocket =====================
function startChat(firebaseUser) {
    if (user && user.uid === firebaseUser.uid && ws) return;
    user = firebaseUser;
    hasJoinedBefore = false;
    renderedIds.clear();
    el.messages.replaceChildren();
    el.currentUser.textContent = user.displayName || user.email || '';
    updateUserCount(0);
    showScreen('chat');
    setStatus('connecting');
    connect();
    el.input.focus();
}

function disconnect() {
    generation++;
    clearTimeout(reconnectTimer);
    stopTyping();
    clearTypers();
    const socket = ws;
    ws = null;
    user = null;
    if (socket) socket.close();
}

async function connect() {
    const myGeneration = ++generation;

    let token;
    try {
        token = await getSessionToken();
    } catch (error) {
        if (myGeneration !== generation) return;
        if (error.authFailed) {
            addNotice('Tu sesión no es válida. Inicia sesión de nuevo.', true);
            disconnect();
            return signOut(auth);
        }
        console.error(error);
        return scheduleReconnect();
    }
    if (myGeneration !== generation) return;

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${location.host}`);
    ws = socket;

    // El primer mensaje autentica la conexión con el JWT
    socket.addEventListener('open', () => send({ type: 'auth', token }));

    socket.addEventListener('message', (event) => {
        let msg;
        try {
            msg = JSON.parse(event.data);
        } catch {
            return;
        }
        handleServerMessage(msg);
    });

    socket.addEventListener('close', (event) => {
        if (socket !== ws) return; // conexión antigua
        ws = null;
        isTyping = false;
        clearTypers();
        if (event.code === AUTH_CLOSE_CODE) {
            addNotice('El servidor rechazó la sesión. Reintentando…', true);
        }
        scheduleReconnect();
    });

    socket.addEventListener('error', (error) => console.error('Error WebSocket:', error));
}

function scheduleReconnect() {
    if (!user) return;
    if (el.status.dataset.state !== 'reconnecting') setStatus('disconnected');
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
        setStatus('reconnecting');
        connect();
    }, RECONNECT_DELAY);
}

function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
        return true;
    }
    return false;
}

function handleServerMessage(msg) {
    switch (msg.type) {
        case 'history':
            (msg.messages || []).forEach(addMessage);
            el.messages.scrollTop = el.messages.scrollHeight;
            break;
        case 'joined':
            setStatus('connected');
            updateUserCount(msg.users);
            addNotice(hasJoinedBefore ? 'Reconectado al chat' : `Te uniste al chat como ${msg.username}`);
            hasJoinedBefore = true;
            break;
        case 'users':
            updateUserCount(msg.count);
            break;
        case 'message':
            removeTyper(msg.senderId);
            addMessage(msg);
            break;
        case 'system':
            if (msg.event === 'leave') removeTyper(msg.senderId);
            addNotice(msg.text);
            break;
        case 'typing':
            if (msg.isTyping) addTyper(msg.senderId, msg.username);
            else removeTyper(msg.senderId);
            break;
        case 'error':
            addNotice(msg.text, true);
            break;
    }
}

// ===================== Render =====================
function formatTime(iso) {
    const date = new Date(iso);
    if (isNaN(date)) return '';
    const today = new Date().toDateString() === date.toDateString();
    const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return today ? time : `${date.toLocaleDateString()} ${time}`;
}

function isNearBottom() {
    const m = el.messages;
    return m.scrollHeight - m.scrollTop - m.clientHeight < 80;
}

function append(node, forceScroll) {
    const stick = forceScroll || isNearBottom();
    el.messages.appendChild(node);
    if (stick) el.messages.scrollTop = el.messages.scrollHeight;
}

function addMessage(msg) {
    if (msg.id) {
        if (renderedIds.has(msg.id)) return; // evita duplicados al reconectar
        renderedIds.add(msg.id);
    }

    const own = Boolean(user) && msg.senderId === user.uid;
    const bubble = document.createElement('div');
    bubble.className = `msg ${own ? 'msg--propio' : 'msg--ajeno'}`;

    if (!own) {
        const author = document.createElement('span');
        author.className = 'msg__autor';
        author.textContent = msg.username;
        bubble.appendChild(author);
    }

    const text = document.createElement('p');
    text.className = 'msg__texto';
    text.textContent = msg.text; // textContent evita XSS

    const time = document.createElement('time');
    time.className = 'msg__hora';
    time.dateTime = msg.timestamp;
    time.textContent = formatTime(msg.timestamp);

    bubble.append(text, time);
    append(bubble, own);
}

function addNotice(text, isError = false) {
    const notice = document.createElement('div');
    notice.className = isError ? 'aviso aviso--error' : 'aviso';
    notice.textContent = text;
    append(notice, false);
}

function updateUserCount(count) {
    el.userCount.textContent = Number.isFinite(count) ? count : 0;
}

// ===================== "escribiendo…" =====================
function addTyper(id, name) {
    const existing = typers.get(id);
    if (existing) clearTimeout(existing.timer);
    typers.set(id, { username: name, timer: setTimeout(() => removeTyper(id), TYPING_EXPIRE) });
    renderTyping();
}

function removeTyper(id) {
    const existing = typers.get(id);
    if (!existing) return;
    clearTimeout(existing.timer);
    typers.delete(id);
    renderTyping();
}

function clearTypers() {
    typers.forEach((t) => clearTimeout(t.timer));
    typers.clear();
    renderTyping();
}

function renderTyping() {
    const names = [...typers.values()].map((t) => t.username);
    let text = '';
    if (names.length === 1) text = `${names[0]} está escribiendo…`;
    else if (names.length === 2) text = `${names[0]} y ${names[1]} están escribiendo…`;
    else if (names.length > 2) text = 'Varias personas están escribiendo…';
    el.typing.textContent = text;
}

function stopTyping() {
    clearTimeout(typingTimer);
    if (isTyping) {
        isTyping = false;
        send({ type: 'typing', isTyping: false });
    }
}

// ===================== Envío y validación =====================
function showHint(text, kind = '') {
    el.hint.textContent = text;
    el.hint.dataset.kind = kind;
}

function updateCounter() {
    const length = el.input.value.trim().length;
    el.counter.textContent = `${length}/${MAX_MESSAGE_LENGTH}`;
    el.counter.classList.toggle('char-counter--excedido', length > MAX_MESSAGE_LENGTH);
    if (length <= MAX_MESSAGE_LENGTH && el.hint.dataset.kind === 'largo') showHint('');
}

el.input.addEventListener('input', () => {
    updateCounter();
    if (el.hint.dataset.kind === 'vacio') showHint('');

    if (el.input.value.trim()) {
        if (!isTyping && send({ type: 'typing', isTyping: true })) isTyping = true;
        clearTimeout(typingTimer);
        typingTimer = setTimeout(stopTyping, TYPING_IDLE);
    } else {
        stopTyping();
    }
});

el.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = el.input.value.trim();

    if (!text) {
        showHint('No puedes enviar un mensaje vacío.', 'vacio');
        return el.input.focus();
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
        showHint(`El mensaje es demasiado largo (máximo ${MAX_MESSAGE_LENGTH} caracteres).`, 'largo');
        return el.input.focus();
    }
    if (!send({ type: 'message', text })) {
        return showHint('No hay conexión con el servidor.', 'conexion');
    }

    stopTyping();
    showHint('');
    el.input.value = '';
    updateCounter();
    el.input.focus();
});

// ===================== Inicio =====================
updateThemeButton();
setAuthMode('login');
showScreen('loading');

try {
    const response = await fetch('/api/config');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const firebaseConfig = await response.json();
    auth = getAuth(initializeApp(firebaseConfig));

    onAuthStateChanged(auth, (firebaseUser) => {
        if (registering) return; // el registro llama a startChat cuando termina
        if (firebaseUser) {
            startChat(firebaseUser);
        } else {
            disconnect();
            showScreen('auth');
            el.emailInput.focus();
        }
    });
} catch (error) {
    console.error(error);
    el.loadingText.textContent = 'No se pudo cargar la configuración de Firebase. Revisa el servidor y el archivo .env.';
}
