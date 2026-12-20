// node --test workers/cron/index.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { lanzar } from "./src/index.js";

const env = { REPO: "TechECS/zaramapa-estado", RAMA: "main", WORKFLOW: "comprobar.yml", GITHUB_TOKEN: "t" };

test("lanza comprobar.yml en main", async () => {
  let pedido;
  await lanzar(env, async (url, op) => { pedido = { url, op }; return new Response(null, { status: 204 }); });
  assert.equal(pedido.url, "https://api.github.com/repos/TechECS/zaramapa-estado/actions/workflows/comprobar.yml/dispatches");
  assert.equal(pedido.op.method, "POST");
  assert.deepEqual(JSON.parse(pedido.op.body), { ref: "main" });
  assert.equal(pedido.op.headers.Authorization, "Bearer t");
});

test("falla si GitHub no acepta", async () => {
  await assert.rejects(lanzar(env, async () => new Response("Bad credentials", { status: 401 })), /HTTP 401/);
});
