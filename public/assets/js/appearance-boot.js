// Aplica el tema y el tamaño de letra guardados antes de pintar la página (evita el parpadeo).
(function () {
  try {
    var root = document.documentElement;
    var theme = localStorage.getItem('autolavado.tema');
    if (theme === 'dark' || theme === 'bw') root.setAttribute('data-theme', theme);
    var fs = parseFloat(localStorage.getItem('autolavado.letra'));
    if (fs >= 0.9 && fs <= 1.5) root.style.setProperty('--fs', String(fs));
  } catch (e) { /* almacenamiento no disponible: se usan los valores por defecto */ }
})();
