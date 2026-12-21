// Reglas puras (sin red) para clasificar cada entorno. Tests: node --test scripts/
// Las mismas reglas que usa la contingencia por bloqueos de IP en TechECS/ZaraMapa (scripts/contingencia/deteccion.mjs).

// Rangos IPv4 publicados por Cloudflare (https://www.cloudflare.com/ips-v4).
export const RANGOS_CLOUDFLARE = [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18",
  "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17",
  "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22"
];
const aNumero = ip => ip.split(".").reduce((n, o) => n * 256 + Number(o), 0);
const RANGOS = RANGOS_CLOUDFLARE.map(r => {
  const [base, bits] = r.split("/");
  const tam = 2 ** (32 - Number(bits));
  const ini = Math.floor(aNumero(base) / tam) * tam;
  return [ini, ini + tam];
});
export const esIPv4 = s => /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(s) && s.split(".").every(o => Number(o) <= 255);
export const esCloudflare = ip => esIPv4(ip) && RANGOS.some(([a, b]) => { const n = aNumero(ip); return n >= a && n < b; });
export const leerBloqueadas = texto => [...new Set(String(texto).split(/[\s,]+/).map(s => s.trim()).filter(esIPv4))];

/**
 * ¿Desde dónde se sirve? Manda lo que dice la propia web (meta zm-plataforma y cabeceras); si no responde, el DNS.
 * En contingencia el CNAME apunta a *.netlify.app sin proxy; normalmente es un CNAME con proxy y resuelve a IP de Cloudflare.
 * @returns {"cloudflare"|"netlify"|"desconocida"}
 */
export function plataformaDe(dns, http) {
  if (http?.meta === "netlify" || http?.netlifyId || /netlify/i.test(http?.servidor || "")) return "netlify";
  if (http?.cfRay || /cloudflare/i.test(http?.servidor || "")) return "cloudflare";
  if (/\.netlify\.app\.?$/i.test(dns?.cname || "")) return "netlify";
  if (dns?.ips?.length && dns.ips.every(esCloudflare)) return "cloudflare";
  if (dns?.ips?.length) return "netlify";
  return "desconocida";
}

// Mismo umbral que la contingencia (deteccion.mjs): con 5 o más IP de Cloudflare bloqueadas se considera que hay bloqueo.
export const UMBRAL_BLOQUEO = 5;

/**
 * Estado que se muestra: normal (Cloudflare y responde), contingencia (Netlify y responde),
 * bloqueado (sigue en Cloudflare durante un bloqueo: responde desde fuera de España, pero en España probablemente no carga),
 * degradado (responde con error HTTP) o caida (no responde).
 * El monitor corre fuera de España, así que un 200 desde Cloudflare no prueba que la web cargue en España.
 * @param bloqueo {cloudflare: nº de IP de Cloudflare bloqueadas, propias: IP del dominio que están en la lista}
 */
export function estadoDe(plataforma, http, bloqueo = {}) {
  if (!http || !http.codigo) return "caida";
  if (http.codigo >= 400) return "degradado";
  if (plataforma === "netlify") return "contingencia";
  if (plataforma === "cloudflare" && ((bloqueo.propias || 0) > 0 || (bloqueo.cloudflare || 0) >= UMBRAL_BLOQUEO)) return "bloqueado";
  return "normal";
}

/**
 * Espejo de Netlify: ok si sirve la copia de ZaraMapa (meta zm-plataforma=netlify);
 * sin-creditos si Netlify lo ha pausado («Site not available»); caido si no responde o da error.
 */
export function estadoEspejo(http) {
  if (http?.pausado) return "sin-creditos";
  if (!http?.codigo || http.codigo >= 400) return "caido";
  return http.meta === "netlify" ? "ok" : "caido";
}

const NOMBRE_ENTORNO = { produccion: "producción", pruebas: "pruebas", previa: "web previa" };
// Entornos sin espejo en Netlify: con bloqueo no hay contingencia a la que pasar.
const SIN_ESPEJO = new Set(["previa"]);

/** ¿Es la redirección de Cloudflare Access al inicio de sesión? (la web previa sin sesión) */
export function esAccesoCloudflare(r) {
  const destino = r?.headers?.get?.("location") || "";
  return r?.status >= 300 && r?.status < 400 && /^https:\/\/[^/]+\.cloudflareaccess\.com\//i.test(destino);
}

/** Alertas activas a partir de estado.json: cada una con un título estable (identifica su issue) y un detalle. */
export function alertasDe(estado) {
  const alertas = [];
  for (const [clave, e] of Object.entries(estado.entornos || {})) {
    const quien = `${e.nombre} (${NOMBRE_ENTORNO[clave] || clave})`;
    if (e.estado === "caida") alertas.push({ titulo: `Caída: ${quien}`, detalle: `No responde (${e.http.error || "sin respuesta"}).` });
    if (e.estado === "degradado") alertas.push({ titulo: `Error HTTP: ${quien}`, detalle: `Responde con HTTP ${e.http.codigo}.` });
    if (e.estado === "bloqueado") alertas.push({ titulo: `Bloqueo: ${quien} sigue en Cloudflare`, detalle: SIN_ESPEJO.has(clave)
      ? `${estado.bloqueos?.cloudflare ?? "?"} IP de Cloudflare bloqueadas según hayahora.futbol: en España probablemente no carga. No tiene espejo en Netlify; se recupera sola cuando acabe el bloqueo.`
      : `${estado.bloqueos?.cloudflare ?? "?"} IP de Cloudflare bloqueadas según hayahora.futbol y la web no ha pasado a Netlify: en España probablemente no carga. ¿Está activada en CONTINGENCIA_ENTORNOS?` });
    if (e.estado === "contingencia") alertas.push({ titulo: `CONTINGENCIA: ${quien} se sirve desde Netlify`, detalle: `Cloudflare bloqueado: ${estado.bloqueos?.cloudflare ?? "?"} IP de Cloudflare bloqueadas según hayahora.futbol.` });
  }
  for (const [clave, e] of Object.entries(estado.espejos || {})) {
    const quien = `espejo ${e.nombre} (${NOMBRE_ENTORNO[clave] || clave})`;
    if (e.estado === "sin-creditos") alertas.push({ titulo: `Sin créditos: ${quien}`, detalle: "Netlify muestra «Site not available»: probablemente se han agotado los créditos del mes. Si hay un bloqueo, la contingencia no podrá servir la web." });
    if (e.estado === "caido") alertas.push({ titulo: `No funciona: ${quien}`, detalle: `HTTP ${e.http.codigo || "sin respuesta"}${e.http.error ? ` (${e.http.error})` : ""}; o no sirve la copia de ZaraMapa.` });
  }
  return alertas;
}
