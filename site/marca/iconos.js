/* Biblioteca de iconos de ZaraMapa (rejilla 24 × 24, trazo de 2 px, extremos redondeados).
   Los glifos se dibujan en blanco sobre fondo de marca (o en marino sobre fondos claros).
   La misma biblioteca se usa en el mapa (marcadores, panel «Capas», ventanas) y en la guía de identidad
   (herramientas/iconos.py de TechECS/zaramapa-marca lee este archivo).
   Se edita solo en TechECS/zaramapa-marca; en los demás repositorios es una copia sincronizada. */
(function () {
  const MARINO = "#1D233D", NARANJA = "#E05A36", NARANJA_D = "#C4421F", AMARILLO = "#F7C06D", CIELO = "#8ECAE6", CREMA = "#FCF7F2", GRIS = "#8A90A0";
  // clave -> trazados (24 × 24)
  const G = {
    fuel: '<path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16"/><path d="M4 21h11"/><path d="M7.5 8h4"/><path d="M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
    // plug («Punto de recarga»): el surtidor de «fuel» con un rayo dentro, para que se lean como familia
    plug: '<path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16"/><path d="M4 21h11"/><path d="M10.5 6.5L8 11h3l-2.5 4.5"/><path d="M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
    truck: '<path d="M2 6h11v11H2z"/><path d="M13 9.5h4l3 3.5v4h-7"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/>',
    camera: '<rect x="3" y="7" width="13" height="10" rx="2.5"/><path d="M16 11l5-3v8l-5-3"/>',
    bus: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16"/><path d="M7 17v3M17 17v3"/><circle cx="8" cy="14" r=".7"/><circle cx="16" cy="14" r=".7"/>',
    tram: '<path d="M12 3V1M8 1h8"/><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14"/><path d="M8 17l-2 4M16 17l2 4"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14"/><path d="M8 17l-2 4M16 17l2 4"/><circle cx="9" cy="14" r=".7"/><circle cx="15" cy="14" r=".7"/>',
    // card («Tarjeta bus»): tarjeta con el símbolo de pago sin contacto; marca los puntos de recarga y venta de la tarjeta del bus
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M6 9.5h6"/><path d="M14.5 12.5a2.5 2.5 0 0 1 0 3"/><path d="M17 11a5 5 0 0 1 0 6"/>',
    station: '<path d="M3 10l9-6 9 6"/><path d="M5 10v11M19 10v11M3 21h18"/><circle cx="12" cy="11.5" r="2.3"/><path d="M12 10.6v1l.8.6M9.5 21v-4h5v4"/>',
    bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-8h5l3 8"/><path d="M10 8H8M10.8 12H17"/>',
    moto: '<circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M8.5 17H13l4-8h-2.5M17 9h2.5"/><path d="M5.5 11h5l2.5 6"/>',
    bikepark: '<circle cx="7" cy="11" r="3"/><circle cx="17" cy="11" r="3"/><path d="M7 11l3-5h4l3 5M10 6H8.5"/><path d="M3 20h18M7 14v6M17 14v6"/>',
    sinkhole: '<ellipse cx="12" cy="12" rx="9" ry="6"/><ellipse cx="12" cy="12.5" rx="4" ry="2.4"/><path d="M12 15v4"/>',
    village: '<path d="M3 20v-8l5-4 5 4v8z"/><path d="M13 20v-5l4-3 4 3v5M2 20h20"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
    // wall («Muralla»): lienzo de muralla almenado; capas de murallas y patrimonio desaparecido
    wall: '<path d="M3 21V6h3.6v3h3.6V6h3.6v3h3.6V6H21v15z"/><path d="M3 15h18M12 9v6M7.5 15v6M16.5 15v6"/>',
    taxi: '<path d="M5 17V13l1.8-4.5A2 2 0 0 1 8.7 7h6.6a2 2 0 0 1 1.9 1.5L19 13v4"/><rect x="3" y="13" width="18" height="5" rx="1.5"/><path d="M10 4h4v3h-4z"/><path d="M7.5 15.5h.01M16.5 15.5h.01"/>',
    parking: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M10 17V8h3a3 3 0 0 1 0 6h-3"/>',
    pharmacy: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    antenna: '<path d="M12 12v9"/><circle cx="12" cy="10" r="2"/><path d="M7.5 5.5a6.4 6.4 0 0 0 0 9M16.5 5.5a6.4 6.4 0 0 1 0 9"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.4"/>',
    stop: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    // barrier («Obra»): icono propio de obraseincidenciaszaragoza.es (proyecto hermano y fuente de cortes y obras). Marca las obras en el mapa y enlaza a esa web.
    barrier: '<rect x="2.5" y="6" width="19" height="7" rx="1"/><path d="M6.5 13l4-7M12 13l4-7M17.5 13l3.5-6"/><path d="M6 13v7M18 13v7M4 20h4M16 20h4"/>',
    storm: '<path d="M7 16a4 4 0 0 1-.5-7.9A5.5 5.5 0 0 1 17 7.5a4 4 0 0 1 .5 8.5"/><path d="M12 11l-2.5 4h3l-2 4"/>',
    thermo: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/>',
    air: '<path d="M3 8h10a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
    flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-3 2-3 5-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z"/>',
    wave: '<path d="M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-1"/><path d="M2 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3-2 5-1"/>',
    rail: '<path d="M8 3l-3 18M16 3l3 18M6.5 8h11M5.8 14h12.4"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M12 8l-2 5 3 2 1 6M10 13l-3 3M12 8l4 3 2 1"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M6.5 17H20v4H6.5A2.5 2.5 0 0 1 4 19.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
    bank: '<path d="M3 10l9-6 9 6z"/><path d="M6 11v7M10 11v7M14 11v7M18 11v7M3 21h18"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 9"/>',
    // Servicios de proximidad (capas «Servicios de proximidad» y «Ciudad de los 15 minutos»)
    health: '<path d="M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.4 12 20 12 20z"/><path d="M7 12.5h2.5l1.5-2.5 2 4 1.5-1.5H17"/>',
    school: '<rect x="5" y="7" width="14" height="14" rx="3"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7"/><path d="M8.5 13h7v4"/>',
    cart: '<path d="M2.5 3.5h2.5l2.5 11.5h10.5l2-8H6.3"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    tree: '<circle cx="12" cy="9" r="6"/><path d="M12 15v6M9 21h6M12 12l-2.5-2.5"/>',
    sport: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    // Patrimonio y culto (capas de Explorar: «Zaragoza desaparecida», «Término municipal»…)
    tower: '<path d="M6.5 21V9h11v12"/><path d="M5 9V4h3v2h2.5V4h3v2H16V4h3v5z"/><path d="M10 21v-3.5a2 2 0 0 1 4 0V21"/><path d="M11 12h2"/><path d="M4 21h16"/>',
    gate: '<path d="M4 21V10a8 8 0 0 1 16 0v11"/><path d="M2.5 21h19"/><path d="M9 21v-7.5a3 3 0 0 1 6 0V21"/>',
    church: '<path d="M12 2v5M9.5 4h5"/><path d="M5 21v-9l7-5 7 5v9"/><path d="M3.5 21h17"/><path d="M10 21v-3.5a2 2 0 0 1 4 0V21"/>',
    mosque: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 15 7 7 0 1 1-5-15z"/><circle cx="18.5" cy="9.5" r="1.5"/>',
    synagogue: '<path d="M12 2.5l8.5 14.5h-17z"/><path d="M12 21.5L3.5 7h17z"/>',
    temple: '<path d="M12 2v3"/><path d="M4 9l8-4 8 4z"/><path d="M6.5 9v3.5M17.5 9v3.5"/><path d="M3.5 15.5l8.5-3 8.5 3z"/><path d="M6 15.5V21M18 15.5V21M3 21h18"/>',
    // snow («Refugio climático»): copo de nieve
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2"/>',
    pin: '<path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  // emoji que hoy usa el mapa -> clave de glifo
  const MAPA = { "⛽": "fuel", "🔌": "plug", "💳": "card", "🚚": "truck", "📷": "camera", "🚌": "bus", "🚊": "tram", "🚆": "train", "🚉": "station", "🚲": "bike", "🏍️": "moto", "🚕": "taxi",
    "🅿️": "parking", "💊": "pharmacy", "📡": "antenna", "⚠️": "warn", "⛔": "stop", "🚧": "barrier", "⛈️": "storm", "🌡️": "thermo", "🌫️": "air", "🔥": "flame", "📍": "pin", "🕳️": "sinkhole", "⛪": "church", "🕌": "mosque", "🕍": "synagogue", "🛕": "temple", "🗼": "tower", "🚪": "gate", "❄️": "snow", "🩺": "health", "🎒": "school", "🛒": "cart", "🌳": "tree", "🏊": "sport", "📚": "book", "🌾": "village", "🧭": "compass", "🌊": "wave", "🛤️": "rail", "🚴": "bike", "🚶": "walk",
    // capas de «Explorar Zaragoza» (content/capas/)
    "🏛️": "bank", "🧱": "wall", "💥": "warn", "🚗": "chart", "🏠": "village", "👵": "chart", "💧": "wave" };
  // Fondo de marca por clave: un color por familia (brand-guide.md, apartado 5). Solo la paleta principal.
  // «sem»: el color lo decide quien llama (estado: abierta/cerrada, tipo de incidencia, categoría de la capa…)
  const E = {
    // Naranja: tráfico, vehículo propio e incidencias
    fuel: { bg: NARANJA }, plug: { bg: NARANJA }, parking: { bg: NARANJA }, truck: { bg: NARANJA, sem: 1 }, camera: { bg: NARANJA },
    warn: { bg: NARANJA, sem: 1 }, stop: { bg: NARANJA, sem: 1 }, barrier: { bg: NARANJA, sem: 1 }, flame: { bg: NARANJA }, walk: { bg: NARANJA },
    // Marino: transporte público y movilidad
    bus: { bg: MARINO }, tram: { bg: MARINO }, train: { bg: MARINO }, station: { bg: MARINO }, rail: { bg: MARINO }, card: { bg: MARINO },
    bike: { bg: MARINO }, bikepark: { bg: MARINO }, moto: { bg: MARINO }, taxi: { bg: MARINO },
    // Azul cielo: servicios, salud, clima y agua
    pharmacy: { bg: CIELO, sem: 1 }, health: { bg: CIELO, sem: 1 }, school: { bg: CIELO, sem: 1 }, cart: { bg: CIELO, sem: 1 }, sport: { bg: CIELO, sem: 1 },
    book: { bg: CIELO, sem: 1 }, tree: { bg: CIELO, sem: 1 }, antenna: { bg: CIELO }, storm: { bg: CIELO }, thermo: { bg: CIELO }, air: { bg: CIELO }, wave: { bg: CIELO },
    // Amarillo: Explorar (lugares, territorio e historia)
    pin: { bg: AMARILLO }, compass: { bg: AMARILLO }, sinkhole: { bg: AMARILLO }, wall: { bg: AMARILLO }, bank: { bg: AMARILLO }, chart: { bg: AMARILLO },
    village: { bg: AMARILLO }, flag: { bg: AMARILLO },
    tower: { bg: AMARILLO, sem: 1 }, gate: { bg: AMARILLO, sem: 1 }, church: { bg: AMARILLO, sem: 1 }, mosque: { bg: AMARILLO, sem: 1 }, synagogue: { bg: AMARILLO, sem: 1 }, temple: { bg: AMARILLO, sem: 1 },
    snow: { bg: CIELO, sem: 1 }
  };
  const lum = hex => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const fgDe = bg => (/^#[0-9a-f]{6}$/i.test(bg) && lum(bg) > .3 ? MARINO : "#FFFFFF");
  const clave = e => MAPA[e] || (G[e] ? e : null);
  const svg = (k, px, fg) => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${G[k]}</svg>`;
  const fondo = (k, bg) => (E[k].sem && bg ? bg : E[k].bg);
  // Marcador redondo con el glifo (para Leaflet)
  function marcador(e, bg, tam) {
    const k = clave(e); if (!k) return null; const b = fondo(k, bg), fg = fgDe(b);
    return `<div class="zm-mk" style="width:${tam}px;height:${tam}px;background:${b}">${svg(k, Math.round(tam * .62), fg)}</div>`;
  }
  // Fichita pequeña para listas del panel «Capas»
  function ficha(e, tam) {
    const k = clave(e); if (!k) return null; const b = E[k].bg;
    return `<span class="zm-ch" style="width:${tam}px;height:${tam}px;background:${b}">${svg(k, Math.round(tam * .66), fgDe(b))}</span>`;
  }
  // Cabecera de las ventanas emergentes: sustituye el emoji de .pop-ico por el glifo
  function popup(root) {
    (root || document).querySelectorAll(".pop-ico").forEach(el => {
      const k = clave(el.textContent.trim()); if (!k || el.dataset.zm) return;
      const b = fondo(k, el.style.backgroundColor ? rgbAHex(el.style.backgroundColor) : null);
      el.dataset.zm = "1"; el.style.background = b; el.innerHTML = svg(k, 20, fgDe(b));
    });
  }
  function rgbAHex(s) { const m = /rgb\((\d+),\s*(\d+),\s*(\d+)/.exec(s); return m ? "#" + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, "0")).join("") : null; }
  const i = (k, px) => `<svg class="zm-i" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${G[k]}</svg>`;
  window.ZMIcons = { i, G, MAPA, E, svg, clave, marcador, ficha, popup, fgDe, colores: { MARINO, NARANJA, NARANJA_D, AMARILLO, CIELO, CREMA, GRIS } };
})();
