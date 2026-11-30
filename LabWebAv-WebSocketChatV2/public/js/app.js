(() => {
    'use strict';

    const MAX_MESSAGE_LENGTH = 500;
    const MAX_USERNAME_LENGTH = 20;
    const RECONNECT_DELAY = 3000;     // espera antes de reconectar
    const TYPING_IDLE = 2000;         // tras 2 s sin teclear se deja de "escribir"
    const TYPING_EXPIRE = 5000;       // seguridad: borra indicadores huérfanos

    const $ = (id) => document.getElementById(id);
    const el = {
        joinScreen: $('joinScreen'),
        joinForm: $('joinForm'),
        usernameInput: $('usernameInput'),
        joinError: $('joinError'),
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
        themeToggle: $('themeToggle'),
        leaveBtn: $('leaveBtn')
    };

    let ws = null;
    let myId = null;
    let username = null;
    let hasJoinedBefore = false;
    let leaving = false;
    let reconnectTimer = null;
    let typingTimer = null;
    let isTyping = false;
    const typers = new Map(); // senderId -> { username, timer }

    // ---------- Almacenamiento seguro ----------
    const store = {
        get(key) { try { return localStorage.getItem(key); } catch { return null; } },
        set(key, value) { try { localStorage.setItem(key, value); } catch { /* sin almacenamiento */ } }
    };

    // ---------- Modo claro / oscuro (se recuerda en localStorage) ----------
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

    // ---------- Indicador de estado ----------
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

    // ---------- Conexión WebSocket ----------
    function connect() {
        const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
        const socket = new WebSocket(`${protocol}//${location.host}`);
        ws = socket;

        socket.addEventListener('open', () => {
            send({ type: 'join', username });
        });

        socket.addEventListener('message', (event) => {
            let msg;
            try {
                msg = JSON.parse(event.data);
            } catch {
                return;
            }
            handleServerMessage(msg);
        });

        socket.addEventListener('close', () => {
            if (socket !== ws) return; // conexión antigua (por ejemplo, tras "Salir")
            myId = null;
            isTyping = false;
            clearTypers();
            if (leaving) return;

            // Primero "Desconectado"; mientras sigan fallando los intentos se mantiene "Reconectando…"
            if (el.status.dataset.state !== 'reconnecting') setStatus('disconnected');
            clearTimeout(reconnectTimer);
            reconnectTimer = setTimeout(() => {
                setStatus('reconnecting');
                connect();
            }, RECONNECT_DELAY);
        });

        socket.addEventListener('error', (error) => {
            console.error('Error WebSocket:', error);
        });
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
            case 'joined':
                myId = msg.id;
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

    // ---------- Render de mensajes ----------
    function formatTime(iso) {
        const date = new Date(iso);
        if (isNaN(date)) return '';
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
        const own = msg.senderId === myId;
        const bubble = document.createElement('div');
        bubble.className = `msg ${own ? 'msg--propio' : 'msg--ajeno'}`;

        // Recibidos muestran el nombre de quien envía
        if (!own) {
            const author = document.createElement('span');
            author.className = 'msg__autor';
            author.textContent = msg.username;
            bubble.appendChild(author);
        }

        // textContent evita inyección de HTML (XSS)
        const text = document.createElement('p');
        text.className = 'msg__texto';
        text.textContent = msg.text;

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

    // ---------- Indicador "escribiendo…" (de otros usuarios) ----------
    function addTyper(id, name) {
        const existing = typers.get(id);
        if (existing) clearTimeout(existing.timer);
        const timer = setTimeout(() => removeTyper(id), TYPING_EXPIRE);
        typers.set(id, { username: name, timer });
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

    // ---------- Aviso propio de "escribiendo" ----------
    function stopTyping() {
        clearTimeout(typingTimer);
        if (isTyping) {
            isTyping = false;
            send({ type: 'typing', isTyping: false });
        }
    }

    // ---------- Validación del mensaje ----------
    function updateCounter() {
        const length = el.input.value.trim().length;
        el.counter.textContent = `${length}/${MAX_MESSAGE_LENGTH}`;
        el.counter.classList.toggle('char-counter--excedido', length > MAX_MESSAGE_LENGTH);
        if (length <= MAX_MESSAGE_LENGTH && el.hint.dataset.kind === 'largo') showHint('');
    }

    function showHint(text, kind = '') {
        el.hint.textContent = text;
        el.hint.dataset.kind = kind;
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
            el.input.focus();
            return;
        }
        if (text.length > MAX_MESSAGE_LENGTH) {
            showHint(`El mensaje es demasiado largo (máximo ${MAX_MESSAGE_LENGTH} caracteres).`, 'largo');
            el.input.focus();
            return;
        }
        if (!send({ type: 'message', text })) {
            showHint('No hay conexión con el servidor.', 'conexion');
            return;
        }

        stopTyping();
        showHint('');
        el.input.value = '';
        updateCounter();
        el.input.focus();
    });

    // ---------- Ingreso y salida ----------
    el.joinForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = el.usernameInput.value.trim();

        if (!name) {
            el.joinError.textContent = 'Por favor ingresa tu nombre de usuario.';
            el.usernameInput.focus();
            return;
        }
        if (name.length > MAX_USERNAME_LENGTH) {
            el.joinError.textContent = `El nombre no puede superar ${MAX_USERNAME_LENGTH} caracteres.`;
            return;
        }

        el.joinError.textContent = '';
        username = name;
        store.set('chat-username', name);
        leaving = false;
        hasJoinedBefore = false;
        el.messages.replaceChildren();
        updateUserCount(0);

        el.joinScreen.hidden = true;
        el.chatScreen.hidden = false;
        el.meta.hidden = false;
        el.leaveBtn.hidden = false;

        setStatus('connecting');
        connect();
        el.input.focus();
    });

    el.leaveBtn.addEventListener('click', () => {
        leaving = true;
        clearTimeout(reconnectTimer);
        stopTyping();
        if (ws) ws.close();

        el.chatScreen.hidden = true;
        el.meta.hidden = true;
        el.leaveBtn.hidden = true;
        el.joinScreen.hidden = false;
        el.usernameInput.focus();
    });

    // ---------- Inicio ----------
    updateThemeButton();
    el.usernameInput.value = store.get('chat-username') || '';
    el.usernameInput.focus();
})();
