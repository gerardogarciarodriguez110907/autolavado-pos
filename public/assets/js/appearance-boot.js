// Aplica la apariencia guardada (tema, daltonismo, color principal y tamaño de letra)
// antes de pintar la página, para evitar el parpadeo. También expone las funciones de color
// que usa el panel de apariencia (ui/appearance.js).
(function () {
  var root = document.documentElement;
  var KEYS = { theme: 'autolavado.tema', size: 'autolavado.letra', accent: 'autolavado.acento', cvd: 'autolavado.daltonismo', sim: 'autolavado.daltonismo.simular' };
  var DEFAULT_ACCENT = '#d9571a';
  var DARK_SURFACE = '#162130';

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map(function (v) { return Math.round(v).toString(16).padStart(2, '0'); }).join('');
  }
  function mix(hex, other, t) {
    var a = hexToRgb(hex), b = hexToRgb(other);
    return rgbToHex(a.map(function (v, i) { return v + (b[i] - v) * t; }));
  }
  function luminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  // Oscurece (hacia negro) o aclara (hacia blanco) hasta lograr el contraste pedido (WCAG 1.4.3).
  function ensure(hex, against, ratio, towards) {
    var c = hex;
    for (var t = 0; t <= 1 && contrast(c, against) < ratio; t += 0.03) c = mix(hex, towards, t);
    return c;
  }
  function isHex(v) { return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v); }

  // Calcula los tonos del color principal para que siempre cumplan contraste AA.
  function applyAccent(hex, theme) {
    var s = root.style;
    if (!isHex(hex) || hex.toLowerCase() === DEFAULT_ACCENT) {
      ['--orange', '--orange-600', '--orange-text', '--orange-soft', '--accent-hover'].forEach(function (p) { s.removeProperty(p); });
      return;
    }
    var button = ensure(hex, '#ffffff', 4.6, '#000000');
    s.setProperty('--orange', button);
    s.setProperty('--orange-600', button);
    s.setProperty('--accent-hover', mix(button, '#000000', 0.15));
    s.setProperty('--orange-soft', mix(hex, '#ffffff', 0.55));
    s.setProperty('--orange-text', theme === 'dark' ? ensure(hex, DARK_SURFACE, 5, '#ffffff') : ensure(hex, '#ffffff', 5, '#000000'));
  }

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // Daltonismo: cada tipo usa un color principal que esa persona distingue bien.
  // Rojo-verde (protanopía y deuteranopía) → azul; azul-amarillo (tritanopía) → rojo frambuesa.
  var CVD_TYPES = ['protan', 'deutan', 'tritan'];
  var CVD_ACCENTS = { protan: '#0072b2', deutan: '#0072b2', tritan: '#c2185b' };
  function cvdType() {
    var v = read(KEYS.cvd);
    if (v === 'on') v = 'deutan'; // versión anterior: un solo interruptor
    return CVD_TYPES.indexOf(v) >= 0 ? v : null;
  }
  // Aplica el color principal efectivo: el del modo daltonismo si está activo, si no el elegido.
  function refreshAccent() {
    var t = root.getAttribute('data-theme');
    var cvd = cvdType();
    applyAccent(cvd ? CVD_ACCENTS[cvd] : read(KEYS.accent), t);
  }

  window.AutolavadoTheme = {
    KEYS: KEYS, DEFAULT_ACCENT: DEFAULT_ACCENT, CVD_TYPES: CVD_TYPES,
    applyAccent: applyAccent, refreshAccent: refreshAccent, cvdType: cvdType, isHex: isHex, read: read,
  };

  var theme = read(KEYS.theme);
  if (theme === 'dark' || theme === 'bw') root.setAttribute('data-theme', theme);
  var cvd = cvdType();
  if (cvd) {
    root.setAttribute('data-cvd', cvd);
    if (read(KEYS.sim) === 'on') root.setAttribute('data-cvd-sim', cvd);
  }
  var fs = parseFloat(read(KEYS.size));
  if (fs >= 0.9 && fs <= 1.5) root.style.setProperty('--fs', String(fs));
  refreshAccent();
})();
