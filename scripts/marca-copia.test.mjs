// Comprueba las copias de la marca (origen: TechECS/zaramapa-marca, sincronizar/copia.test.mjs; es una copia sincronizada):
//   1. nadie las ha editado a mano: coinciden con la huella de marca.lock.json
//   2. todas las variables --zm-* que usa este repositorio existen en la marca
// Si falla, no se corrige aquí: el cambio se hace en zaramapa-marca y llega con un PR automático.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

let raiz = dirname(fileURLToPath(import.meta.url));
while (!existsSync(join(raiz, "marca.lock.json")) && dirname(raiz) !== raiz) raiz = dirname(raiz);
const enRepo = existsSync(join(raiz, "marca.lock.json"));
const { archivos } = enRepo ? JSON.parse(readFileSync(join(raiz, "marca.lock.json"), "utf8")) : { archivos: {} };

test("las copias de marca no se han editado aquí", { skip: !enRepo }, () => {
  const distintas = Object.entries(archivos)
    .filter(([f, h]) => !existsSync(join(raiz, f)) || createHash("sha256").update(readFileSync(join(raiz, f))).digest("hex") !== h)
    .map(([f]) => f);
  assert.deepEqual(distintas, [], "El cambio se hace en TechECS/zaramapa-marca y llega solo");
});

test("las variables --zm-* que se usan existen", { skip: !enRepo }, () => {
  const texto = f => (existsSync(join(raiz, f)) ? readFileSync(join(raiz, f), "utf8") : "");
  const lista = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: raiz, encoding: "utf8" }).split("\n").filter(f => /\.(css|html|m?js)$/.test(f));
  const definidas = new Set(Object.keys(archivos).filter(f => /\.(css|js)$/.test(f)).flatMap(f => [...texto(f).matchAll(/(--zm-[\w-]+)\s*:/g)].map(m => m[1])));
  const faltan = new Set(lista.flatMap(f => [...texto(f).matchAll(/var\((--zm-[\w-]+)/g)].map(m => m[1])).filter(v => !definidas.has(v)));
  assert.deepEqual([...faltan], []);
});
