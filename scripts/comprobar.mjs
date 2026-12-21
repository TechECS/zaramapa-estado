// Comprueba el estado de ZaraMapa (producción, pruebas y la web previa) y si están en modo CONTINGENCIA (servidos desde Netlify).
// Escribe en DATOS (carpeta de la rama «datos»):
//   estado.json               última comprobación, completa
//   historial/AAAA-MM.json    una entrada compacta por comprobación (lo que pinta la línea de tiempo)
//   eventos.json              solo los cambios de estado (últimos 500)
// Con GITHUB_TOKEN y GITHUB_REPOSITORY, además abre una issue por cada alerta activa y la cierra cuando se resuelve
// (así llega el aviso al correo o a la app de GitHub).
// Sin dependencias: Node 20+.
import { resolve4, resolveCname } from "node:dns/promises";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { alertasDe, esAccesoCloudflare, estadoDe, estadoEspejo, esCloudflare, leerBloqueadas, plataformaDe } from "./reglas.mjs";

const DATOS = process.env.DATOS || "datos";
const FUENTE_BLOQUEOS = "https://hayahora.futbol/estado/blocked-any.txt";
const ENTORNOS = [
  { clave: "produccion", nombre: "www.zaramapa.es" },
  { clave: "pruebas", nombre: "zgz.techecs.eu" },
  // Web previa (Cloudflare Pages, rama «previa» de ZaraMapa): borradores y programados, protegida con Cloudflare Access.
  // Sin sesión responde 302 al inicio de sesión de Access: se da por buena si llega ahí. No tiene espejo en Netlify.
  { clave: "previa", nombre: "previa.mapa-zaragoza.pages.dev", acceso: true }
];
// Espejos de Netlify de la contingencia. Si se agotan los créditos, Netlify pausa el sitio («Site not available»).
const ESPEJOS = [
  { clave: "produccion", nombre: "zaramapa.netlify.app" },
  { clave: "pruebas", nombre: "dev-zaramapa.netlify.app" }
];
const UA = "zaramapa-estado (monitor del proyecto ZaraMapa)";

async function dns(nombre) {
  const cname = await resolveCname(nombre).catch(() => []);
  const ips = await resolve4(nombre).catch(() => []);
  return { cname: cname[0] || null, ips };
}

async function http(nombre, { acceso = false } = {}) {
  const inicio = performance.now();
  try {
    // Tras Cloudflare Access no se sigue la redirección: basta con ver que Cloudflare responde y manda al inicio de sesión.
    const r = await fetch(`https://${nombre}/`, { headers: { "User-Agent": UA }, redirect: acceso ? "manual" : "follow", signal: AbortSignal.timeout(20000) });
    const html = await r.text();
    const ms = Math.round(performance.now() - inicio);
    const pausado = /site not available|usage limits|has been paused/i.test(html);
    const meta = html.match(/<meta\s+name=["']zm-plataforma["']\s+content=["']([^"']+)["']/i);
    return {
      codigo: r.status, ms,
      servidor: r.headers.get("server") || null,
      cfRay: r.headers.has("cf-ray"),
      netlifyId: r.headers.has("x-nf-request-id"),
      meta: meta ? meta[1] : null,
      pausado,
      ...(acceso ? { acceso: esAccesoCloudflare(r) } : {})
    };
  } catch (err) {
    return { codigo: 0, ms: Math.round(performance.now() - inicio), error: String(err.cause?.code || err.name || err.message) };
  }
}

async function bloqueos() {
  try {
    const r = await fetch(FUENTE_BLOQUEOS, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const ips = leerBloqueadas(await r.text());
    return { ok: true, total: ips.length, cloudflare: ips.filter(esCloudflare).length, ips };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

const leerJSON = async (ruta, porDefecto) => { try { return JSON.parse(await readFile(ruta, "utf8")); } catch { return porDefecto; } };

const ahora = new Date();
const bl = await bloqueos();
const entornos = {};
for (const e of ENTORNOS) {
  const [d, h] = await Promise.all([dns(e.nombre), http(e.nombre, e)]);
  const plataforma = plataformaDe(d, h);
  const ipsBloqueadas = bl.ok ? d.ips.filter(ip => bl.ips.includes(ip)) : [];
  const estado = estadoDe(plataforma, h, bl.ok ? { cloudflare: bl.cloudflare, propias: ipsBloqueadas.length } : {});
  entornos[e.clave] = { nombre: e.nombre, estado, plataforma, dns: d, http: h, ipsBloqueadas };
  console.log(`${e.nombre}: ${estado} (${plataforma}) · HTTP ${h.codigo} en ${h.ms} ms · DNS ${d.cname || d.ips.join(", ")}`);
}
const espejos = {};
for (const e of ESPEJOS) {
  const h = await http(e.nombre);
  const estado = estadoEspejo(h);
  espejos[e.clave] = { nombre: e.nombre, estado, http: h };
  console.log(`${e.nombre}: ${estado} · HTTP ${h.codigo} en ${h.ms} ms`);
}
console.log(bl.ok ? `hayahora.futbol: ${bl.total} IP bloqueadas, ${bl.cloudflare} de Cloudflare` : `hayahora.futbol: sin datos (${bl.error})`);

const estado = {
  t: ahora.toISOString(),
  entornos,
  espejos,
  bloqueos: bl.ok ? { total: bl.total, cloudflare: bl.cloudflare } : { error: bl.error }
};
await mkdir(join(DATOS, "historial"), { recursive: true });

// Eventos: solo cuando cambia el estado de un entorno respecto a la comprobación anterior.
const previo = await leerJSON(join(DATOS, "estado.json"), null);
const eventos = await leerJSON(join(DATOS, "eventos.json"), []);
for (const [clave, e] of Object.entries(entornos)) {
  const antes = previo?.entornos?.[clave]?.estado;
  if (antes !== e.estado) eventos.push({ t: estado.t, entorno: clave, de: antes || null, a: e.estado, http: e.http.codigo, cf: bl.ok ? bl.cloudflare : null });
}
for (const [clave, e] of Object.entries(espejos)) {
  const antes = previo?.espejos?.[clave]?.estado;
  if (antes !== e.estado) eventos.push({ t: estado.t, espejo: clave, de: antes || null, a: e.estado, http: e.http.codigo });
}
await writeFile(join(DATOS, "eventos.json"), JSON.stringify(eventos.slice(-500), null, 1) + "\n");
await writeFile(join(DATOS, "estado.json"), JSON.stringify(estado, null, 2) + "\n");

// Historial compacto, un archivo por mes.
const ruta = join(DATOS, "historial", `${estado.t.slice(0, 7)}.json`);
const mes = await leerJSON(ruta, []);
const corto = e => [e.estado, e.http.codigo, e.http.ms];
const cortoE = e => [e.estado, e.http.codigo];
mes.push({ t: estado.t, p: corto(entornos.produccion), d: corto(entornos.pruebas), v: corto(entornos.previa), np: cortoE(espejos.produccion), nd: cortoE(espejos.pruebas), cf: bl.ok ? bl.cloudflare : null });
await writeFile(ruta, "[\n" + mes.map(x => JSON.stringify(x)).join(",\n") + "\n]\n");

// Avisos: una issue abierta por alerta activa; se cierra sola al resolverse.
const REPO = process.env.GITHUB_REPOSITORY, TOKEN = process.env.GITHUB_TOKEN;
if (REPO && TOKEN) {
  const gh = async (ruta, opciones = {}) => {
    const r = await fetch(`https://api.github.com/repos/${REPO}${ruta}`, { ...opciones, headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": UA } });
    if (!r.ok) throw new Error(`GitHub ${ruta}: HTTP ${r.status}`);
    return r.json();
  };
  try {
    const activas = alertasDe(estado);
    const abiertas = await gh("/issues?state=open&labels=alerta&per_page=100");
    for (const a of activas) {
      if (abiertas.some(i => i.title === a.titulo)) continue;
      await gh("/issues", { method: "POST", body: JSON.stringify({ title: a.titulo, body: `${a.detalle}\n\nDetectado: ${estado.t}. Se cerrará sola cuando se resuelva.`, labels: ["alerta"] }) });
      console.log(`::warning::Aviso abierto: ${a.titulo}`);
    }
    for (const i of abiertas) {
      if (activas.some(a => a.titulo === i.title)) continue;
      await gh(`/issues/${i.number}/comments`, { method: "POST", body: JSON.stringify({ body: `Resuelto: ${estado.t}.` }) });
      await gh(`/issues/${i.number}`, { method: "PATCH", body: JSON.stringify({ state: "closed", state_reason: "completed" }) });
      console.log(`Aviso cerrado: ${i.title}`);
    }
  } catch (err) { console.log(`::warning::No se pudieron gestionar los avisos: ${err.message}`); }
}
