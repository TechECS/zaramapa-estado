// Worker «zaramapa-estado-cron»: cada 5 minutos (Cron Trigger en wrangler.toml) lanza con «workflow_dispatch»
// el workflow «Comprobar estado» de TechECS/zaramapa-estado.
// Secreto: GITHUB_TOKEN (fine-grained, solo TechECS/zaramapa-estado, Actions: Read and write).
// Lo guarda .github/workflows/worker.yml desde el secreto CRON_GITHUB_TOKEN del repositorio.
export async function lanzar(env, fetcher = fetch) {
  const url = `https://api.github.com/repos/${env.REPO}/actions/workflows/${env.WORKFLOW}/dispatches`;
  const r = await fetcher(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "zaramapa-estado-cron",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ ref: env.RAMA })
  });
  // Un error hace que la ejecución salga como fallida en Cloudflare → Workers → zaramapa-estado-cron → Logs.
  if (r.status !== 204) throw new Error(`${env.WORKFLOW}: GitHub respondió HTTP ${r.status} ${await r.text()}`);
}

export default {
  async scheduled(_controller, env) {
    if (!env.GITHUB_TOKEN) throw new Error("Falta el secreto GITHUB_TOKEN");
    await lanzar(env);
    console.log(`Lanzado ${env.REPO} ${env.WORKFLOW}`);
  }
};
