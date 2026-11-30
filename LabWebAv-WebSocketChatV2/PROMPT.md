# Prompt utilizado (Parte 5 – WebChat Sofisticado)

Tengo un chat en tiempo real hecho con Node.js, Express y la librería `ws` (WebSocket). El servidor (`index.js`) recibe mensajes JSON `{ username, text }` y los reenvía a todos los clientes conectados (broadcasting); el cliente es un único `index.html` con el CSS y el JavaScript embebidos.

Crea una nueva versión más sofisticada del chat (servidor y cliente) que cumpla estas condiciones:

1. **Burbujas tipo WhatsApp:** los mensajes recibidos se alinean a la izquierda y muestran el nombre del usuario que los envía; los mensajes enviados por mí se alinean a la derecha. Cada mensaje muestra la hora, y el servidor debe enviarla dentro del JSON (campo `timestamp` en formato ISO).
2. **Estilos propios:** usa una hoja de estilos CSS propia (sin Bootstrap ni Tailwind) con una paleta definida mediante variables CSS como `--color-fondo`, `--color-burbuja-propia`, `--color-burbuja-ajena`, `--color-texto`, etc.
3. **Responsive:** el chat debe adaptarse bien a pantallas de computadora y de smartphone.
4. **Modo claro y oscuro:** un botón para alternar el tema; la elección se guarda en `localStorage` y se recuerda al abrir de nuevo el chat (sin parpadeo al cargar).
5. **Archivos separados:** el HTML, el CSS y el JavaScript deben estar en archivos independientes (`public/index.html`, `public/css/styles.css`, `public/js/app.js`).
6. **Indicador de estado de la conexión:** conectado / desconectado / reconectando, con reconexión automática cada 3 segundos.
7. **Presencia:** avisos del sistema “X se unió al chat” / “X salió del chat” y un contador de usuarios en línea.
8. **Indicador “escribiendo…”:** cuando otro usuario está escribiendo se muestra “Nombre está escribiendo…”, y desaparece al enviar o tras 2 segundos sin teclear.
9. **Validación:** rechazar mensajes vacíos o de más de 500 caracteres, tanto en el cliente (con mensaje de aviso y contador de caracteres) como en el servidor. El nombre de usuario es obligatorio y de máximo 20 caracteres.

Requisitos técnicos adicionales:
- Define un protocolo JSON con un campo `type` (`join`, `message`, `typing` desde el cliente; `joined`, `message`, `system`, `users`, `typing`, `error` desde el servidor).
- Cada conexión recibe un identificador único del servidor para que el cliente sepa qué mensajes son propios.
- Muestra el texto de los mensajes con `textContent` (no `innerHTML`) para evitar inyección de HTML/XSS.
- Mantén `express.static('public')` y el puerto 3000, con los scripts `npm start` y `npm run dev`.
- Comenta el código en español.
