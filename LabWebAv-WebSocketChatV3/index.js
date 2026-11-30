// ===== Variables de entorno leídas desde el archivo .env =====
require('dotenv').config({ quiet: true });

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');

const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const MAX_MESSAGE_LENGTH = 500;
const MAX_USERNAME_LENGTH = 20;
const HISTORY_LIMIT = 50;
const AUTH_TIMEOUT = 5000; // ms para autenticarse tras abrir el WebSocket

// Orígenes (dominios) desde los que se aceptan conexiones
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || `http://localhost:${PORT}`)
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

const REQUIRED_VARS = ['JWT_SECRET', 'FIREBASE_API_KEY', 'FIREBASE_AUTH_DOMAIN', 'FIREBASE_PROJECT_ID'];
const missing = REQUIRED_VARS.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`❌ Faltan variables en el archivo .env: ${missing.join(', ')}`);
  console.error('   Copia .env.example como .env y complétalo (ver README.md).');
  process.exit(1);
}

// ===== Firebase Admin (verifica tokens y guarda en Firestore) =====
const appOptions = { projectId: process.env.FIREBASE_PROJECT_ID };
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
  ? path.resolve(__dirname, process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
  : null;

if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
  appOptions.credential = cert(JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8')));
} else {
  console.warn('⚠️  No se encontró la cuenta de servicio de Firebase: los mensajes NO se guardarán en Firestore.');
}

initializeApp(appOptions);
const firebaseAuth = getAuth();
// Sin cuenta de servicio no se usa Firestore (el chat funciona, pero sin historial)
const messagesCollection = appOptions.credential ? getFirestore().collection('messages') : null;

// ===== Utilidades =====
const now = () => new Date().toISOString();

function isAllowedOrigin(origin) {
  return Boolean(origin) && ALLOWED_ORIGINS.includes(origin.replace(/\/$/, ''));
}

function cleanUsername(name, email) {
  const base = (name || (email ? email.split('@')[0] : '') || 'Usuario').trim();
  return base.slice(0, MAX_USERNAME_LENGTH);
}

// ===== Express (API + archivos estáticos) =====
const app = express();

// Solo se aceptan peticiones a la API desde los dominios permitidos
app.use('/api', (req, res, next) => {
  const origin = req.get('origin');
  if (origin && !isAllowedOrigin(origin)) {
    console.warn(`🚫 Petición HTTP rechazada desde origen no permitido: ${origin}`);
    return res.status(403).json({ error: 'Origen no permitido' });
  }
  next();
});

// Configuración pública de Firebase para el cliente (también sale del .env)
app.get('/api/config', (req, res) => {
  res.json({
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.FIREBASE_PROJECT_ID,
    appId: process.env.FIREBASE_APP_ID || undefined
  });
});

// Intercambia el ID token de Firebase por un JWT propio del chat
app.post('/api/session', async (req, res) => {
  const header = req.get('authorization') || '';
  const idToken = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!idToken) return res.status(401).json({ error: 'Falta el token de Firebase' });

  try {
    const decoded = await firebaseAuth.verifyIdToken(idToken);
    const username = cleanUsername(decoded.name, decoded.email);
    const token = jwt.sign({ sub: decoded.uid, name: username }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    res.json({ token, username, uid: decoded.uid });
  } catch (error) {
    console.warn('🔒 Token de Firebase inválido:', error.code || error.message);
    res.status(401).json({ error: 'Token de Firebase inválido o expirado' });
  }
});

app.use(express.static(path.join(__dirname, 'public')));

const server = app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`🌐 Orígenes permitidos: ${ALLOWED_ORIGINS.join(', ')}`);
});

// ===== Servidor WebSocket =====
const wss = new WebSocket.Server({
  server,
  maxPayload: 16 * 1024,
  // Rechaza el handshake si el origen no es un dominio permitido
  verifyClient: (info, done) => {
    if (isAllowedOrigin(info.origin)) return done(true);
    console.warn(`🚫 WebSocket rechazado desde origen no permitido: ${info.origin || '(sin origen)'}`);
    done(false, 403, 'Origen no permitido');
  }
});

// uid -> número de conexiones abiertas (un usuario puede tener varias pestañas)
const onlineUsers = new Map();

function send(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
}

function broadcast(payload, except = null) {
  wss.clients.forEach((client) => {
    if (client !== except && client.user) send(client, payload);
  });
}

function sendError(ws, text) {
  send(ws, { type: 'error', text, timestamp: now() });
}

async function loadHistory() {
  if (!messagesCollection) return [];
  try {
    const snapshot = await messagesCollection.orderBy('createdAt', 'desc').limit(HISTORY_LIMIT).get();
    return snapshot.docs.reverse().map((doc) => {
      const data = doc.data();
      return {
        type: 'message',
        id: doc.id,
        senderId: data.uid,
        username: data.username,
        text: data.text,
        timestamp: data.createdAt.toDate().toISOString()
      };
    });
  } catch (error) {
    console.error('Error leyendo historial de Firestore:', error.message);
    return [];
  }
}

async function saveMessage(user, text, createdAt) {
  if (!messagesCollection) return null;
  try {
    const ref = await messagesCollection.add({
      uid: user.uid,
      username: user.username,
      text,
      createdAt: Timestamp.fromDate(createdAt)
    });
    return ref.id;
  } catch (error) {
    console.error('Error guardando mensaje en Firestore:', error.message);
    return null;
  }
}

// ----- Manejadores -----
async function handleAuth(ws, msg) {
  if (ws.user) return;

  let payload;
  try {
    payload = jwt.verify(String(msg.token || ''), JWT_SECRET);
  } catch {
    sendError(ws, 'Sesión inválida o expirada. Vuelve a iniciar sesión.');
    return ws.close(4001, 'JWT inválido');
  }

  clearTimeout(ws.authTimer);
  ws.user = { uid: payload.sub, username: cleanUsername(payload.name) };

  const connections = (onlineUsers.get(ws.user.uid) || 0) + 1;
  onlineUsers.set(ws.user.uid, connections);

  // Historial guardado en Firestore
  send(ws, { type: 'history', messages: await loadHistory() });
  send(ws, { type: 'joined', id: ws.user.uid, username: ws.user.username, users: onlineUsers.size, timestamp: now() });

  if (connections === 1) {
    broadcast(
      { type: 'system', event: 'join', senderId: ws.user.uid, username: ws.user.username, text: `${ws.user.username} se unió al chat`, timestamp: now() },
      ws
    );
  }
  broadcast({ type: 'users', count: onlineUsers.size }, ws);
  console.log(`➕ ${ws.user.username} se unió. En línea: ${onlineUsers.size}`);
}

async function handleMessage(ws, msg) {
  const text = typeof msg.text === 'string' ? msg.text.trim() : '';
  if (!text) return sendError(ws, 'No se permiten mensajes vacíos.');
  if (text.length > MAX_MESSAGE_LENGTH) {
    return sendError(ws, `El mensaje supera el máximo de ${MAX_MESSAGE_LENGTH} caracteres.`);
  }

  const createdAt = new Date();
  const id = (await saveMessage(ws.user, text, createdAt)) || crypto.randomUUID();

  broadcast({
    type: 'message',
    id,
    senderId: ws.user.uid,
    username: ws.user.username,
    text,
    timestamp: createdAt.toISOString()
  });
}

function handleTyping(ws, msg) {
  broadcast(
    { type: 'typing', senderId: ws.user.uid, username: ws.user.username, isTyping: Boolean(msg.isTyping) },
    ws
  );
}

wss.on('connection', (ws) => {
  ws.user = null;

  // Si no se autentica a tiempo, se cierra la conexión
  ws.authTimer = setTimeout(() => {
    if (!ws.user) ws.close(4001, 'Autenticación requerida');
  }, AUTH_TIMEOUT);

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(data);
    } catch {
      return sendError(ws, 'Formato JSON inválido.');
    }

    const type = msg && msg.type;
    if (type === 'auth') return handleAuth(ws, msg);
    if (!ws.user) return sendError(ws, 'Debes autenticarte primero.');

    if (type === 'message') return handleMessage(ws, msg);
    if (type === 'typing') return handleTyping(ws, msg);
    sendError(ws, 'Tipo de mensaje desconocido.');
  });

  ws.on('close', () => {
    clearTimeout(ws.authTimer);
    if (!ws.user) return;

    const remaining = (onlineUsers.get(ws.user.uid) || 1) - 1;
    if (remaining > 0) {
      onlineUsers.set(ws.user.uid, remaining);
      return;
    }

    onlineUsers.delete(ws.user.uid);
    broadcast(
      { type: 'system', event: 'leave', senderId: ws.user.uid, username: ws.user.username, text: `${ws.user.username} salió del chat`, timestamp: now() },
      ws
    );
    broadcast({ type: 'users', count: onlineUsers.size }, ws);
    console.log(`➖ ${ws.user.username} salió. En línea: ${onlineUsers.size}`);
  });

  ws.on('error', (error) => {
    console.error('Error WebSocket:', error.message);
  });
});
