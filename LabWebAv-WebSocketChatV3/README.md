# Chat WebSocket v3 – Oportunidades de mejora (punto extra)

Versión del chat de la Parte 5 con las cinco mejoras opcionales del laboratorio:

| Mejora | Cómo se implementó |
|---|---|
| Login con autenticación (Firebase → Authentication) | Pantalla de inicio de sesión / registro con correo y contraseña, y botón «Continuar con Google» (`public/js/app.js`). |
| Chats guardados en base de datos (Firebase → Firestore) | Cada mensaje se guarda en la colección `messages`; al entrar se cargan los últimos 50 (`index.js`). |
| JWT para la autenticación | El cliente envía su ID token de Firebase (que es un JWT) a `POST /api/session`; el servidor lo verifica con Firebase Admin y entrega un **JWT propio** firmado con `JWT_SECRET`. El WebSocket solo acepta mensajes después de recibir `{ "type": "auth", "token": "<JWT>" }` válido; si no llega en 5 s o es inválido, cierra la conexión (código 4001). |
| Validar conexiones de un dominio específico | `verifyClient` del servidor WebSocket rechaza (403) cualquier `Origin` que no esté en `ALLOWED_ORIGINS`; la API `/api` hace lo mismo. |
| Variables de entorno desde `.env` | `dotenv` carga `.env`; el servidor no arranca si faltan variables obligatorias. Plantilla en `.env.example`. |

## Flujo de autenticación

```
Navegador ──(correo/contraseña o Google)──► Firebase Authentication
    │◄──────────── ID token de Firebase (JWT) ──────────┘
    │
    ├─ POST /api/session  (Authorization: Bearer <ID token>)
    │      servidor: verifyIdToken() ──► firma JWT propio (1 h)
    │◄──── { token }
    │
    └─ WebSocket (Origin validado) ──► { type: "auth", token } ──► jwt.verify()
                                         └─ historial de Firestore + chat
```

## Configurar Firebase (una sola vez)

1. Entra a <https://console.firebase.google.com> y crea un proyecto (Google Analytics no es necesario).
2. **Authentication** → *Comenzar* → pestaña *Método de inicio de sesión*: habilita **Correo electrónico/contraseña** y **Google**.
   - En *Configuración → Dominios autorizados* ya viene `localhost`. Si vas a probar con tu IP (por ejemplo `192.168.1.25`), agrégala ahí.
3. **Firestore Database** → *Crear base de datos* → modo **producción** (el servidor escribe con permisos de administrador, así que las reglas pueden negar todo acceso directo desde el navegador).
4. **Configuración del proyecto** (ícono de engranaje) → *General* → *Tus apps* → agrega una app **Web** (`</>`). Copia `apiKey`, `authDomain`, `projectId` y `appId` al archivo `.env`.
5. **Configuración del proyecto** → *Cuentas de servicio* → *Generar nueva clave privada*. Guarda el archivo descargado en esta carpeta con el nombre `serviceAccountKey.json`.

> `.env` y `serviceAccountKey.json` están en `.gitignore`: **no se suben a GitHub** ni deben ir en el comprimido del entregable.

## Ejecutar

```bash
npm install
npm run dev
```

Abre <http://localhost:3000>, crea una cuenta y chatea. Abre otro navegador con otra cuenta para ver los mensajes en tiempo real. Los mensajes aparecen en Firebase → Firestore → colección `messages`.

### Probar que se rechazan otros dominios

Con el servidor corriendo, en la consola del navegador de cualquier otra página (por ejemplo `https://example.com`):

```js
new WebSocket('ws://localhost:3000')   // → falla: el servidor responde 403 "Origen no permitido"
```

En la terminal del servidor aparecerá `🚫 WebSocket rechazado desde origen no permitido`.
