import { test } from "node:test";
import assert from "node:assert/strict";
import { alertasDe, esAccesoCloudflare, esCloudflare, estadoEspejo, estadoDe, leerBloqueadas, plataformaDe } from "./reglas.mjs";

test("IP de Cloudflare y de Netlify", () => {
  assert.equal(esCloudflare("104.21.28.124"), true);
  assert.equal(esCloudflare("172.67.146.44"), true);
  assert.equal(esCloudflare("18.208.88.157"), false);
});

test("plataforma por la propia web", () => {
  assert.equal(plataformaDe({ ips: ["104.21.16.1"] }, { codigo: 200, meta: "netlify" }), "netlify");
  assert.equal(plataformaDe({ ips: [] }, { codigo: 200, servidor: "Netlify" }), "netlify");
  assert.equal(plataformaDe({ ips: [] }, { codigo: 200, cfRay: true, servidor: "cloudflare" }), "cloudflare");
});

test("plataforma por DNS si la web no responde", () => {
  assert.equal(plataformaDe({ cname: "dev-zaramapa.netlify.app", ips: ["18.208.88.157"] }, { codigo: 0 }), "netlify");
  assert.equal(plataformaDe({ cname: null, ips: ["104.21.16.1", "104.21.32.1"] }, { codigo: 0 }), "cloudflare");
  assert.equal(plataformaDe({ cname: null, ips: [] }, { codigo: 0 }), "desconocida");
});

test("estado", () => {
  assert.equal(estadoDe("cloudflare", { codigo: 200 }), "normal");
  assert.equal(estadoDe("netlify", { codigo: 200 }), "contingencia");
  assert.equal(estadoDe("cloudflare", { codigo: 503 }), "degradado");
  assert.equal(estadoDe("netlify", { codigo: 0 }), "caida");
});

test("bloqueo activo: sigue en Cloudflare con 5 o más IP de Cloudflare bloqueadas o con las suyas en la lista", () => {
  assert.equal(estadoDe("cloudflare", { codigo: 200 }, { cloudflare: 260, propias: 0 }), "bloqueado");
  assert.equal(estadoDe("cloudflare", { codigo: 200 }, { cloudflare: 2, propias: 1 }), "bloqueado");
  assert.equal(estadoDe("cloudflare", { codigo: 200 }, { cloudflare: 4, propias: 0 }), "normal");
  assert.equal(estadoDe("netlify", { codigo: 200 }, { cloudflare: 260, propias: 2 }), "contingencia");
  assert.equal(estadoDe("cloudflare", { codigo: 200 }), "normal");
  const a = alertasDe({ entornos: { produccion: { nombre: "www.zaramapa.es", estado: "bloqueado", http: { codigo: 200 } } }, bloqueos: { cloudflare: 260 } });
  assert.equal(a[0].titulo, "Bloqueo: www.zaramapa.es (producción) sigue en Cloudflare");
});

test("lista de hayahora.futbol", () => {
  assert.deepEqual(leerBloqueadas("1.2.3.4\n1.2.3.4\nbasura\n104.21.1.1"), ["1.2.3.4", "104.21.1.1"]);
});

test("espejos de Netlify", () => {
  assert.equal(estadoEspejo({ codigo: 200, meta: "netlify" }), "ok");
  assert.equal(estadoEspejo({ codigo: 503, pausado: true }), "sin-creditos");
  assert.equal(estadoEspejo({ codigo: 0 }), "caido");
  assert.equal(estadoEspejo({ codigo: 200, meta: null }), "caido");
});

test("alertas", () => {
  const estado = {
    entornos: { pruebas: { nombre: "zgz.techecs.eu", estado: "contingencia", http: { codigo: 200 } }, produccion: { nombre: "www.zaramapa.es", estado: "normal", http: { codigo: 200 } } },
    espejos: { produccion: { nombre: "zaramapa.netlify.app", estado: "sin-creditos", http: { codigo: 503 } } },
    bloqueos: { cloudflare: 41 }
  };
  assert.deepEqual(alertasDe(estado).map(a => a.titulo), [
    "CONTINGENCIA: zgz.techecs.eu (pruebas) se sirve desde Netlify",
    "Sin créditos: espejo zaramapa.netlify.app (producción)"
  ]);
});

test("web previa tras Cloudflare Access", () => {
  const r = (status, location) => ({ status, headers: new Headers(location ? { location } : {}) });
  assert.equal(esAccesoCloudflare(r(302, "https://securetech-net.cloudflareaccess.com/cdn-cgi/access/login/previa.mapa-zaragoza.pages.dev?x=1")), true);
  assert.equal(esAccesoCloudflare(r(302, "https://otra.web/")), false);
  assert.equal(esAccesoCloudflare(r(200)), false);
  // El 302 de Access desde Cloudflare cuenta como normal.
  const h = { codigo: 302, ms: 90, cfRay: true, servidor: "cloudflare", acceso: true };
  assert.equal(estadoDe(plataformaDe({ ips: ["104.21.16.1"] }, h), h), "normal");
});

test("alerta de bloqueo de la web previa sin pedir contingencia", () => {
  const estado = { bloqueos: { cloudflare: 9 }, entornos: { previa: { nombre: "previa.mapa-zaragoza.pages.dev", estado: "bloqueado", http: { codigo: 302 } } } };
  const [a] = alertasDe(estado);
  assert.match(a.titulo, /web previa/);
  assert.doesNotMatch(a.detalle, /CONTINGENCIA_ENTORNOS/);
});
