// Aplica la apariencia guardada (tema, daltonismo, color principal y tamaño de letra)
// antes de pintar la página, para evitar el parpadeo. También expone las funciones de color
// que usa el panel de apariencia (ui/appearance.js).
(function () {
  var root = document.documentElement;
  var KEYS = { theme: 'autolavado.tema', size: 'autolavado.letra', accent: 'autolavado.acento', cvd: 'autolavado.daltonismo', sim: 'autolavado.daltonismo.simular' };
  var DEFAULT_ACCENT = '#d9571a';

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

  // Variables que el color principal sobrescribe: todo el esquema de color de la interfaz.
  var ACCENT_PROPS = ['--orange', '--orange-600', '--orange-text', '--orange-soft', '--accent-hover',
    '--navy', '--navy-600', '--navy-400', '--ink', '--text', '--text-soft', '--muted', '--muted-2', '--icon',
    '--placeholder', '--input-border', '--border', '--border-strong', '--border-hover', '--bg', '--surface',
    '--table-head', '--info-bg', '--hover', '--track', '--tfoot', '--row-hover', '--row-selected', '--skel-a',
    '--skel-b', '--img-bg', '--visit-bg', '--card-box', '--warm-bg', '--nav-active', '--hero-bg'];

  // Calcula toda la paleta a partir del color principal: botones, marca (encabezados, menú activo,
  // tarjeta de promoción), fondos, bordes, tablas y textos. Cada tono se ajusta para cumplir AA.
  function applyAccent(hex, theme) {
    var s = root.style;
    if (!isHex(hex) || hex.toLowerCase() === DEFAULT_ACCENT) {
      ACCENT_PROPS.forEach(function (p) { s.removeProperty(p); });
      return;
    }
    var p = {};
    var button = ensure(hex, '#ffffff', 4.6, '#000000');
    p['--orange'] = button;
    p['--orange-600'] = button;
    p['--accent-hover'] = mix(button, '#000000', 0.15);
    // Marca: versión profunda del color, con texto blanco encima (≥ 7:1).
    var brand = ensure(mix(hex, '#000000', 0.45), '#ffffff', 8, '#000000');
    p['--navy'] = brand;
    p['--navy-600'] = mix(brand, '#ffffff', 0.08);
    p['--navy-400'] = mix(brand, '#ffffff', 0.18);
    p['--nav-active'] = brand;
    p['--hero-bg'] = brand;
    if (theme === 'dark') {
      var base = '#0b0b0d';
      var surface = mix(base, hex, 0.12);
      var bg = mix(base, hex, 0.07);
      var tint = function (t) { return mix(surface, hex, t); };
      p['--bg'] = bg; p['--surface'] = surface;
      p['--table-head'] = tint(0.08); p['--tfoot'] = tint(0.08); p['--card-box'] = tint(0.08);
      p['--info-bg'] = tint(0.14); p['--hover'] = tint(0.1); p['--row-hover'] = tint(0.06);
      p['--row-selected'] = tint(0.25); p['--track'] = mix(bg, '#000000', 0.2);
      p['--skel-a'] = tint(0.08); p['--skel-b'] = tint(0.14); p['--img-bg'] = tint(0.08);
      p['--visit-bg'] = tint(0.2); p['--warm-bg'] = tint(0.16);
      p['--border'] = tint(0.22); p['--border-strong'] = tint(0.3); p['--border-hover'] = tint(0.42);
      var darkest = p['--row-selected'];
      p['--ink'] = ensure(mix(hex, '#ffffff', 0.7), darkest, 7, '#ffffff');
      p['--text'] = ensure(mix(hex, '#ffffff', 0.86), darkest, 9, '#ffffff');
      p['--text-soft'] = ensure(mix(hex, '#ffffff', 0.62), darkest, 5, '#ffffff');
      p['--muted'] = ensure(mix(hex, '#b0b0b0', 0.75), darkest, 4.8, '#ffffff');
      p['--muted-2'] = p['--muted'];
      p['--icon'] = ensure(mix(hex, '#a0a0a0', 0.7), surface, 4.5, '#ffffff');
      p['--placeholder'] = ensure(mix(hex, '#909090', 0.7), surface, 4.6, '#ffffff');
      p['--input-border'] = ensure(mix(hex, '#808080', 0.6), surface, 3.2, '#ffffff');
      p['--orange-text'] = ensure(hex, darkest, 5, '#ffffff');
      p['--orange-soft'] = mix(hex, surface, 0.45);
      p['--nav-active'] = ensure(mix(hex, '#000000', 0.25), '#ffffff', 5, '#000000');
      p['--hero-bg'] = mix(brand, '#000000', 0.35);
    } else {
      var light = function (t) { return mix('#ffffff', hex, t); };
      p['--surface'] = light(0.02);
      p['--bg'] = light(0.07);
      p['--table-head'] = light(0.09); p['--tfoot'] = light(0.07); p['--card-box'] = light(0.09);
      p['--info-bg'] = light(0.1); p['--hover'] = light(0.08); p['--row-hover'] = light(0.05);
      p['--row-selected'] = light(0.18); p['--track'] = light(0.12);
      p['--skel-a'] = light(0.1); p['--skel-b'] = light(0.05); p['--img-bg'] = light(0.12);
      p['--visit-bg'] = light(0.2); p['--warm-bg'] = light(0.1);
      p['--border'] = light(0.16); p['--border-strong'] = light(0.24); p['--border-hover'] = light(0.36);
      var darkestL = p['--row-selected'];
      p['--ink'] = brand;
      p['--text'] = ensure(mix(hex, '#000000', 0.72), darkestL, 12, '#000000');
      p['--text-soft'] = ensure(mix(hex, '#3a3a3a', 0.78), darkestL, 6, '#000000');
      p['--muted'] = ensure(mix(hex, '#5a5a5a', 0.8), darkestL, 5, '#000000');
      p['--muted-2'] = p['--muted'];
      p['--icon'] = ensure(mix(hex, '#606060', 0.75), p['--surface'], 4.5, '#000000');
      p['--placeholder'] = ensure(mix(hex, '#6a6a6a', 0.78), p['--surface'], 4.6, '#000000');
      p['--input-border'] = ensure(mix(hex, '#808080', 0.65), p['--surface'], 3.2, '#000000');
      p['--orange-text'] = ensure(hex, darkestL, 5, '#000000');
      p['--orange-soft'] = mix(hex, '#ffffff', 0.55);
    }
    Object.keys(p).forEach(function (k) { s.setProperty(k, p[k]); });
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
