// Se ejecuta en el <head>: aplica el tema guardado (o el del sistema) antes de pintar.
(function () {
    var theme = null;
    try {
        theme = localStorage.getItem('chat-theme');
    } catch (e) { /* almacenamiento no disponible */ }

    if (theme !== 'light' && theme !== 'dark') {
        theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', theme);
})();
