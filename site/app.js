// Panel de estado de ZaraMapa. Lee lo que guarda el workflow «Comprobar estado» en la rama «datos»
// y, además, comprueba en directo desde el navegador (DNS por HTTPS y si la web abre).
(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  const BASE = params.get("datos") || "https://raw.githubusercontent.com/TechECS/zaramapa-estado/datos/";
  const REFRESCO_MS = 60 * 1000;
  const $ = s => document.querySelector(s);

  // Iconos de la biblioteca de ZaraMapa (public/assets/iconos.js), rejilla 24 × 24.
  const ICONOS = {
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    stop: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
  };
  const icono = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[k]}</svg>`;

  // Estados: color de la guía + icono + texto (nunca solo color). «peso» decide el color de un tramo con varios estados.
  const ESTADOS = {
    normal:         { texto: "Normal",        icono: "check", color: "var(--cielo)",    peso: 1 },
    contingencia:   { texto: "CONTINGENCIA",  icono: "bolt",  color: "var(--amarillo)", peso: 2 },
    bloqueado:      { texto: "Bloqueo activo", icono: "warn", color: "var(--naranja)",  peso: 2.5, oscuro: true },
    degradado:      { texto: "Error HTTP",    icono: "warn",  color: "var(--naranja)",  peso: 3, oscuro: true },
    caida:          { texto: "Caída",         icono: "close", color: "var(--naranja)",  peso: 4, oscuro: true },
    ok:             { texto: "Funciona",      icono: "check", color: "var(--cielo)",    peso: 1 },
    "sin-creditos": { texto: "Sin créditos",  icono: "stop",  color: "var(--naranja)",  peso: 3, oscuro: true },
    caido:          { texto: "No funciona",   icono: "close", color: "var(--naranja)",  peso: 4, oscuro: true },
    desconocido:    { texto: "Sin datos",     icono: "info",  color: "var(--sin-datos)", peso: 0, oscuro: true }
  };
  const est = k => ESTADOS[k] || ESTADOS.desconocido;
  const pastilla = (k, grande) => {
    const e = est(k);
    return `<span class="estado${grande ? " grande" : ""}${e.oscuro ? " oscuro" : ""}" style="--color-estado:${e.color}"><span class="estado-icono">${icono(e.icono)}</span>${e.texto}</span>`;
  };

  const ENTORNOS = { produccion: "Producción", pruebas: "Desarrollo", previa: "Desarrollo (Preview)" };
  // Panel público: las IP y el tipo de acceso solo se enseñan de producción. Los de desarrollo se ven en el backoffice (admin.zaramapa.es).
  const esPublico = clave => clave === "produccion";
  const PLATAFORMAS = { cloudflare: "Cloudflare Pages", netlify: "Netlify (espejo)", desconocida: "—" };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmtHora = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const hora = t => fmtHora.format(new Date(t));
  const haceCuanto = t => {
    const min = Math.round((Date.now() - Date.parse(t)) / 60000);
    if (min < 1) return "hace menos de 1 min";
    if (min < 60) return `hace ${min} min`;
    const h = Math.floor(min / 60);
    return h < 48 ? `hace ${h} h ${min % 60} min` : `hace ${Math.floor(h / 24)} días`;
  };

  async function leer(ruta) {
    const r = await fetch(BASE + ruta, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${ruta}: HTTP ${r.status}`);
    return r.json();
  }

  // ---------- Estado actual ----------
  function pintarActual(estado) {
    const minutos = (Date.now() - Date.parse(estado.t)) / 60000;
    $("#actualizado").textContent = `Última comprobación: ${hora(estado.t)} (${haceCuanto(estado.t)})${minutos > 20 ? " · el monitor lleva un rato sin datos nuevos" : ""}`;

    $("#entornos").innerHTML = Object.entries(estado.entornos).map(([clave, e]) => `
      <article class="tarjeta" style="--color-estado:${est(e.estado).color}">
        <div class="tarjeta-cabeza"><span class="tarjeta-entorno">${ENTORNOS[clave] || esc(clave)}</span>${clave === "produccion" ? `<a class="tarjeta-host" href="https://${esc(e.nombre)}">${esc(e.nombre)}</a>` : ""}</div>
        ${pastilla(e.estado, true)}
        <dl class="datos">
          <dt>Servida desde</dt><dd>${PLATAFORMAS[e.plataforma] || esc(e.plataforma)}</dd>
          <dt>Respuesta</dt><dd>${e.http.codigo ? `HTTP ${e.http.codigo} en ${e.http.ms} ms` : `sin respuesta (${esc(e.http.error || "—")})`}</dd>
          ${esPublico(clave) ? `<dt>IP</dt><dd>${esc(e.dns.ips.join(", ") || "sin respuesta")}</dd>
          ${e.ipsBloqueadas?.length ? `<dt>IP bloqueadas</dt><dd>${esc(e.ipsBloqueadas.join(", "))}</dd>` : ""}` : ""}
        </dl>
      </article>`).join("");

    const b = estado.bloqueos || {};
    const hayBloqueo = (b.cloudflare || 0) >= 5;
    $("#bloqueos").style.setProperty("--color-estado", b.error ? ESTADOS.desconocido.color : hayBloqueo ? "var(--amarillo)" : "var(--cielo)");
    $("#bloqueos").innerHTML = b.error
      ? `<span class="tarjeta-entorno">Bloqueos ahora</span><p class="cifra">—</p><p class="cifra-pie">No se pudo leer hayahora.futbol (${esc(b.error)}).</p>`
      : `<span class="tarjeta-entorno">Bloqueos ahora</span><p class="cifra">${b.cloudflare}</p>
         <p class="cifra-pie">IP de Cloudflare bloqueadas en España (${b.total} en total). Con 5 o más, la contingencia pasa las webs activadas a Netlify.</p>`;

    $("#espejos").innerHTML = Object.entries(estado.espejos || {}).map(([clave, e]) => `
      <article class="tarjeta" style="--color-estado:${est(e.estado).color}">
        <div class="tarjeta-cabeza"><span class="tarjeta-entorno">Espejo de ${(ENTORNOS[clave] || clave).toLowerCase()}</span></div>
        ${pastilla(e.estado)}
        <dl class="datos"><dt>Respuesta</dt><dd>${e.http.codigo ? `HTTP ${e.http.codigo} en ${e.http.ms} ms` : `sin respuesta (${esc(e.http.error || "—")})`}</dd></dl>
      </article>`).join("");

    // Aviso arriba del todo: lo más grave primero.
    const avisos = [];
    for (const [clave, e] of Object.entries(estado.entornos)) {
      if (e.estado === "caida" || e.estado === "degradado") avisos.push({ grave: true, texto: `${ENTORNOS[clave]}: ${est(e.estado).texto.toLowerCase()}` });
      if (e.estado === "bloqueado") avisos.push({ grave: true, texto: `${ENTORNOS[clave]}: bloqueo activo y sigue en Cloudflare (en España probablemente no carga)` });
      if (e.estado === "contingencia") avisos.push({ grave: false, texto: `${ENTORNOS[clave]} en CONTINGENCIA: se sirve desde Netlify` });
    }
    for (const [clave, e] of Object.entries(estado.espejos || {})) {
      if (e.estado !== "ok") avisos.push({ grave: true, texto: `Espejo de ${ENTORNOS[clave].toLowerCase()}: ${est(e.estado).texto.toLowerCase()}` });
    }
    const caja = $("#aviso-global");
    caja.hidden = !avisos.length;
    if (avisos.length) {
      const grave = avisos.some(a => a.grave);
      caja.className = "aviso-global" + (grave ? " grave" : "");
      caja.innerHTML = `<span class="estado-icono">${icono(grave ? "warn" : "bolt")}</span><span>${avisos.map(a => esc(a.texto)).join(" · ")}</span>`;
    }
  }

  // ---------- Historial ----------
  let historial = [], eventos = [], rangoH = 24;
  const FILAS = [
    { k: "p", nombre: "Producción", sub: "www.zaramapa.es" },
    { k: "d", nombre: "Desarrollo" },
    { k: "v", nombre: "Desarrollo (Preview)" },
    { k: "np", nombre: "Espejo producción" },
    { k: "nd", nombre: "Espejo desarrollo" }
  ];

  function tramos() {
    const fin = Date.now(), ini = fin - rangoH * 3600e3;
    const n = rangoH <= 24 ? 288 : rangoH <= 168 ? 168 : 180;
    const paso = (fin - ini) / n;
    const t = Array.from({ length: n }, (_, i) => ({ ini: ini + i * paso, fin: ini + (i + 1) * paso, puntos: [] }));
    for (const h of historial) {
      const ms = Date.parse(h.t);
      if (ms < ini || ms >= fin) continue;
      t[Math.min(n - 1, Math.floor((ms - ini) / paso))].puntos.push(h);
    }
    return t;
  }

  function peorEstado(puntos, k) {
    let peor = null;
    for (const p of puntos) { const s = p[k]?.[0]; if (s && (!peor || est(s).peso > est(peor).peso)) peor = s; }
    return peor || "desconocido";
  }

  function pintarHistorial() {
    const ts = tramos();
    const n = ts.length;
    $("#leyenda").innerHTML = ["normal", "contingencia", "bloqueado", "caida", "desconocido"].map(k =>
      `<span><i style="background:${est(k).color}"></i>${k === "caida" ? "Caída, error o espejo sin servicio" : k === "normal" ? "Normal / espejo funciona" : est(k).texto}</span>`).join("");

    $("#franjas").innerHTML = FILAS.map(f => {
      const rects = ts.map((tr, i) => {
        const s = peorEstado(tr.puntos, f.k);
        return `<rect x="${i}" y="0" width="0.86" height="1" fill="${est(s).color}" data-i="${i}" data-s="${s}"/>`;
      }).join("");
      return `<div class="franja-fila"><div class="franja-nombre">${f.nombre}${f.sub ? `<small>${f.sub}</small>` : ""}</div>
        <svg class="franja" data-fila="${f.k}" viewBox="0 0 ${n} 1" preserveAspectRatio="none" role="img" aria-label="Estado de ${f.nombre}">${rects}</svg></div>`;
    }).join("") + `<p class="eje"><span>${hora(ts[0].ini)}</span><span>ahora</span></p>`;

    for (const svg of document.querySelectorAll(".franja")) {
      svg.addEventListener("pointermove", ev => {
        const r = svg.getBoundingClientRect();
        const i = Math.max(0, Math.min(n - 1, Math.floor((ev.clientX - r.left) / r.width * n)));
        const tr = ts[i], f = FILAS.find(x => x.k === svg.dataset.fila);
        const s = peorEstado(tr.puntos, f.k);
        const ms = tr.puntos.map(p => p[f.k]?.[2]).filter(Number.isFinite);
        mostrarTooltip(ev, `<strong>${f.nombre}</strong>${hora(tr.ini)} – ${hora(tr.fin)}<br>${est(s).texto}${tr.puntos.length ? ` · ${tr.puntos.length} comprobaciones` : ""}${ms.length ? `<br>Respuesta media ${Math.round(ms.reduce((a, b) => a + b, 0) / ms.length)} ms` : ""}`);
      });
      svg.addEventListener("pointerleave", ocultarTooltip);
    }

    pintarBloqueos(ts);
    pintarEventos();
  }

  function pintarBloqueos(ts) {
    const cont = $("#grafico-bloqueos");
    const vals = ts.map(tr => { const v = tr.puntos.map(p => p.cf).filter(Number.isFinite); return v.length ? Math.max(...v) : null; });
    const max = Math.max(5, ...vals.filter(v => v != null));
    if (vals.every(v => v == null)) { cont.innerHTML = '<p class="vacio">Sin datos en este periodo.</p>'; return; }
    const n = ts.length, W = 1000, H = 120, techo = Math.max(20, Math.ceil(max / 10) * 10);
    const y = v => H - (v / techo) * H;
    const ancho = W / n;
    const barras = vals.map((v, i) => v ? `<rect x="${(i * ancho + ancho * 0.1).toFixed(2)}" y="${y(v).toFixed(1)}" width="${Math.max(1, ancho * 0.8).toFixed(2)}" height="${(H - y(v)).toFixed(1)}" rx="${Math.min(2, ancho * 0.4).toFixed(1)}" fill="var(--naranja)"/>` : "").join("");
    const umbral = `<line x1="0" x2="${W}" y1="${y(5)}" y2="${y(5)}" stroke="var(--amarillo)" stroke-dasharray="6 5" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
    const maxVisto = Math.max(0, ...vals.filter(v => v != null));
    cont.innerHTML = `<div class="grafico-eje"><span>${techo}</span><span class="grafico-umbral" style="bottom:${(5 / techo * 100).toFixed(1)}%">umbral de contingencia: 5</span><span>0</span></div>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="IP de Cloudflare bloqueadas; máximo del periodo: ${maxVisto}">
      <g class="rejilla"><line x1="0" x2="${W}" y1="${H}" y2="${H}" vector-effect="non-scaling-stroke"/><line x1="0" x2="${W}" y1="0" y2="0" vector-effect="non-scaling-stroke"/></g>
      ${barras}${umbral}</svg>`;
    const svg = cont.querySelector("svg");
    svg.addEventListener("pointermove", ev => {
      const r = svg.getBoundingClientRect();
      const i = Math.max(0, Math.min(n - 1, Math.floor((ev.clientX - r.left) / r.width * n)));
      mostrarTooltip(ev, `<strong>${vals[i] == null ? "Sin datos" : `${vals[i]} IP bloqueadas`}</strong>${hora(ts[i].ini)} – ${hora(ts[i].fin)}`);
    });
    svg.addEventListener("pointerleave", ocultarTooltip);
  }

  function pintarEventos() {
    const desde = Date.now() - rangoH * 3600e3;
    const filas = eventos.filter(e => Date.parse(e.t) >= desde && e.de).slice(-100).reverse();
    const que = e => e.entorno ? `${ENTORNOS[e.entorno] || e.entorno}` : `Espejo de ${(ENTORNOS[e.espejo] || e.espejo).toLowerCase()}`;
    const celda = s => `<span class="punto" style="background:${est(s).color}"></span>${est(s).texto}`;
    $("#eventos tbody").innerHTML = filas.length
      ? filas.map(e => `<tr><td>${hora(e.t)}</td><td>${que(e)}</td><td>${celda(e.de)}</td><td>${celda(e.a)}</td></tr>`).join("")
      : `<tr><td colspan="4">Sin cambios en este periodo.</td></tr>`;
  }

  // ---------- Tooltip ----------
  const tip = $("#tooltip");
  function mostrarTooltip(ev, html) {
    tip.innerHTML = html; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, ev.clientX - w / 2)) + "px";
    tip.style.top = (ev.clientY - h - 14 < 8 ? ev.clientY + 18 : ev.clientY - h - 14) + "px";
  }
  function ocultarTooltip() { tip.hidden = true; }

  // ---------- En directo desde el navegador ----------
  const RESOLVEDORES = [
    n => fetch(`https://cloudflare-dns.com/dns-query?name=${n}&type=A`, { headers: { Accept: "application/dns-json" } }),
    n => fetch(`https://dns.google/resolve?name=${n}&type=A`)
  ];
  async function dohA(nombre) {
    for (const r of RESOLVEDORES) {
      try { const res = await r(nombre); if (res.ok) return await res.json(); } catch { /* siguiente */ }
    }
    return null;
  }
  async function alcanzable(nombre) {
    const inicio = performance.now();
    try {
      await fetch(`https://${nombre}/robots.txt?zm=${Date.now()}`, { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(10000) });
      return { ok: true, ms: Math.round(performance.now() - inicio) };
    } catch { return { ok: false }; }
  }
  async function directo() {
    const objetivos = [["produccion", "www.zaramapa.es"], ["pruebas", "zgz.techecs.eu"]];
    $("#directo").innerHTML = objetivos.map(([c, n]) => `<article class="tarjeta" id="dir-${c}"><div class="tarjeta-cabeza"><span class="tarjeta-entorno">${ENTORNOS[c]}</span>${c === "produccion" ? `<a class="tarjeta-host" href="https://${n}">${n}</a>` : ""}</div><p class="cifra-pie">Comprobando…</p></article>`).join("");
    await Promise.all(objetivos.map(async ([c, n]) => {
      const [dns, red] = await Promise.all([dohA(n), alcanzable(n)]);
      const resp = dns?.Answer || [];
      const cname = resp.find(a => a.type === 5)?.data?.replace(/\.$/, "");
      const ips = resp.filter(a => a.type === 1).map(a => a.data);
      const plataforma = !dns ? "desconocida" : /netlify\.app$/i.test(cname || "") ? "netlify" : ips.length ? "cloudflare" : "desconocida";
      const estado = !red.ok ? "caida" : plataforma === "netlify" ? "contingencia" : plataforma === "cloudflare" ? "normal" : "desconocido";
      const el = document.getElementById(`dir-${c}`);
      el.style.setProperty("--color-estado", est(estado).color);
      el.querySelector(".cifra-pie").outerHTML = `${pastilla(estado)}<dl class="datos">
        <dt>Tu navegador</dt><dd>${red.ok ? `la abre (${red.ms} ms)` : "no consigue abrirla"}</dd>
        ${esPublico(c) ? `<dt>IP ahora</dt><dd>${dns ? esc(ips.join(", ") || "sin respuesta") : "no se pudo consultar"}</dd>` : ""}
        <dt>Servida desde</dt><dd>${PLATAFORMAS[plataforma]}</dd></dl>`;
    }));
  }

  // ---------- Arranque ----------
  async function cargar() {
    try {
      const estado = await leer("estado.json");
      pintarActual(estado);
    } catch (err) {
      $("#actualizado").textContent = `No se pudo leer el estado (${err.message}). ¿Ha corrido ya el monitor?`;
    }
    const mes = d => d.toISOString().slice(0, 7);
    const ahora = new Date(), antes = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth() - 1, 15));
    const meses = await Promise.all([mes(antes), mes(ahora)].map(m => leer(`historial/${m}.json`).catch(() => [])));
    historial = meses.flat();
    eventos = await leer("eventos.json").catch(() => []);
    pintarHistorial();
  }

  for (const b of document.querySelectorAll(".filtro button")) {
    b.addEventListener("click", () => {
      rangoH = Number(b.dataset.rango);
      for (const o of document.querySelectorAll(".filtro button")) o.setAttribute("aria-pressed", String(o === b));
      pintarHistorial();
    });
  }

  cargar();
  directo();
  setInterval(cargar, REFRESCO_MS);
  setInterval(directo, 5 * REFRESCO_MS);
})();
