const express = require('express');
const WebSocket = require('ws');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const MAX_MESSAGE_LENGTH = 500;
const MAX_USERNAME_LENGTH = 20;

const app = express();

// Servir archivos estáticos (html, css y js por separado)
app.use(express.static('public'));

// Crear servidor HTTP
const server = app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});

// Crear servidor WebSocket (maxPayload evita tramas gigantes)
const wss = new WebSocket.Server({ server, maxPayload: 16 * 1024 });

// ---------- Utilidades ----------

const now = () => new Date().toISOString();

function send(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

// Difusión (broadcasting) solo a los clientes que ya se unieron con un nombre
function broadcast(payload, except = null) {
  wss.clients.forEach((client) => {
    if (client !== except && client.username) {
      send(client, payload);
    }
  });
}

function onlineCount(except = null) {
  let count = 0;
  wss.clients.forEach((client) => {
    if (client !== except && client.username && client.readyState === WebSocket.OPEN) {
      count++;
    }
  });
  return count;
}

function sendError(ws, text) {
  send(ws, { type: 'error', text, timestamp: now() });
}

// ---------- Manejadores por tipo de mensaje ----------

function handleJoin(ws, msg) {
  if (ws.username) return; // ya está unido

  const username = typeof msg.username === 'string' ? msg.username.trim() : '';
  if (!username) return sendError(ws, 'El nombre de usuario es obligatorio.');
  if (username.length > MAX_USERNAME_LENGTH) {
    return sendError(ws, `El nombre no puede superar ${MAX_USERNAME_LENGTH} caracteres.`);
  }

  ws.username = username;
  const users = onlineCount();

  send(ws, { type: 'joined', id: ws.id, username, users, timestamp: now() });
  broadcast(
    { type: 'system', event: 'join', senderId: ws.id, username, text: `${username} se unió al chat`, timestamp: now() },
    ws
  );
  broadcast({ type: 'users', count: users }, ws);
  console.log(`➕ ${username} se unió. En línea: ${users}`);
}

function handleMessage(ws, msg) {
  if (!ws.username) return sendError(ws, 'Debes unirte al chat antes de enviar mensajes.');

  const text = typeof msg.text === 'string' ? msg.text.trim() : '';
  if (!text) return sendError(ws, 'No se permiten mensajes vacíos.');
  if (text.length > MAX_MESSAGE_LENGTH) {
    return sendError(ws, `El mensaje supera el máximo de ${MAX_MESSAGE_LENGTH} caracteres.`);
  }

  broadcast({
    type: 'message',
    id: crypto.randomUUID(),
    senderId: ws.id,
    username: ws.username,
    text,
    timestamp: now()
  });
}

function handleTyping(ws, msg) {
  if (!ws.username) return;
  broadcast(
    { type: 'typing', senderId: ws.id, username: ws.username, isTyping: Boolean(msg.isTyping) },
    ws
  );
}

// ---------- Conexiones ----------

wss.on('connection', (ws) => {
  ws.id = crypto.randomUUID();
  ws.username = null;
  console.log('Cliente conectado. Conexiones:', wss.clients.size);

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(data);
    } catch {
      return sendError(ws, 'Formato JSON inválido.');
    }

    switch (msg && msg.type) {
      case 'join':
        return handleJoin(ws, msg);
      case 'message':
        return handleMessage(ws, msg);
      case 'typing':
        return handleTyping(ws, msg);
      default:
        return sendError(ws, 'Tipo de mensaje desconocido.');
    }
  });

  ws.on('close', () => {
    if (ws.username) {
      const users = onlineCount(ws);
      broadcast(
        { type: 'system', event: 'leave', senderId: ws.id, username: ws.username, text: `${ws.username} salió del chat`, timestamp: now() },
        ws
      );
      broadcast({ type: 'users', count: users }, ws);
      console.log(`➖ ${ws.username} salió. En línea: ${users}`);
    }
  });

  ws.on('error', (error) => {
    console.error('Error WebSocket:', error.message);
  });
});
