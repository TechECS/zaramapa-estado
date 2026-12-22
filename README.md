# Estado de ZaraMapa

Panel que muestra, casi en tiempo real, si funcionan las webs de ZaraMapa y si están en modo **CONTINGENCIA** (servidas desde el espejo de Netlify por los bloqueos de IP de Cloudflare en España), con su historial.

| Qué | Dónde |
|---|---|
| Producción | https://www.zaramapa.es |
| Pruebas | https://zgz.techecs.eu |
| Web previa | https://previa.mapa-zaragoza.pages.dev (borradores y programados, rama `previa`; protegida con Cloudflare Access y sin espejo en Netlify) |
| Espejos de Netlify | https://zaramapa.netlify.app · https://dev-zaramapa.netlify.app |

La contingencia en sí vive en [TechECS/ZaraMapa](https://github.com/TechECS/ZaraMapa) (README, sección de contingencia). Este repositorio solo la observa: no toca DNS ni Netlify y no necesita secretos.

## Cómo funciona
| Pieza | Qué hace |
|---|---|
| `workers/cron/` | Worker de Cloudflare `zaramapa-estado-cron` (cuenta ZaraMapa): un *Cron Trigger* cada 5 min que lanza `comprobar.yml`. Ver «Reloj» |
| `.github/workflows/comprobar.yml` | Lanzado por el Worker (o a mano con *Run workflow*), ejecuta `scripts/comprobar.mjs` y guarda el resultado en la rama `datos` |
| `scripts/comprobar.mjs` | Para cada web: DNS (CNAME e IP), petición HTTPS (código, tiempo, cabeceras y `<meta name="zm-plataforma">`). Para cada espejo: si sirve la copia de ZaraMapa o si Netlify lo ha pausado («Site not available», créditos agotados). Lee las IP bloqueadas de [hayahora.futbol](https://hayahora.futbol) |
| | La web previa está tras Cloudflare Access: sin sesión responde 302 al inicio de sesión de Access y el monitor no sigue la redirección. Cuenta como Normal si Cloudflare responde así (`http.acceso: true`); no comprueba el contenido de detrás |
| `scripts/reglas.mjs` | Las reglas, sin red. Tests: `node --test scripts/reglas.test.mjs` |
| `.github/workflows/borrar-ramas-fusionadas.yml` | Al fusionar un PR borra su rama, salvo `main`, `master`, `develop` y `datos` |
| Rama `datos` | `estado.json` (última comprobación), `historial/AAAA-MM.json` (una entrada por comprobación: `p` producción, `d` pruebas, `v` web previa, `np`/`nd` espejos, `cf` IP bloqueadas), `eventos.json` (solo los cambios). Es un único commit que se reemplaza en cada ejecución: el historial está en los archivos |
| `site/` + `.github/workflows/pages.yml` | El panel, en GitHub Pages. Es público: de pruebas y web previa (en el panel «Desarrollo» y «Desarrollo (Preview)») no enseña IP ni tipo de acceso; eso se ve en el backoffice (admin.zaramapa.es, Entornos). Lee la rama `datos` de raw.githubusercontent.com (caché de hasta 5 min) y se refresca solo cada minuto |

### Estados
| Web | Significa |
|---|---|
| Normal | Se sirve desde Cloudflare Pages y responde |
| CONTINGENCIA | Se sirve desde Netlify (el CNAME apunta a `*.netlify.app` o la web lleva `zm-plataforma=netlify`) y responde |
| Bloqueo activo | Sigue en Cloudflare con 5 o más IP de Cloudflare bloqueadas (o con las suyas en la lista de hayahora.futbol). El monitor corre fuera de España y ve un 200, pero en España probablemente no carga: suele ser una web sin activar en `CONTINGENCIA_ENTORNOS` |
| Error HTTP | Responde con 4xx o 5xx |
| Caída | No responde |

| Espejo | Significa |
|---|---|
| Funciona | Responde y sirve la copia de ZaraMapa |
| Sin créditos | Netlify muestra «Site not available» (pausado por agotar los créditos del mes) |
| No funciona | No responde, da error o no sirve la copia |

### Avisos
Cada alerta activa (web caída o con error, web en CONTINGENCIA, bloqueo activo sin pasar a Netlify, espejo sin créditos o que no funciona) abre una issue con la etiqueta `alerta`, y se cierra sola cuando se resuelve. Para recibirlas en el correo o en la app de GitHub basta con seguir el repositorio (*Watch*).

### «Desde tu conexión»
Además, el panel comprueba en directo desde el navegador de quien lo mira: pregunta a `cloudflare-dns.com` (o `dns.google`) a dónde apunta cada dominio y si su conexión consigue abrir la web. El monitor de Actions corre fuera de España y no ve los bloqueos de los operadores; esto sí, si se abre desde una conexión española.

## Reloj: Worker `zaramapa-estado-cron`
El `schedule` de GitHub se retrasa o se salta ejecuciones (en ZaraMapa llegó a pasar 30 min sin ejecutarse), así que aquí no se usa.
El reloj es un Worker propio, separado del `zaramapa-cron` de ZaraMapa, que cada 5 min llama a la API de GitHub para lanzar `comprobar.yml` en `main`.
Lo publica `.github/workflows/worker.yml` en cada push a `main` que toque `workers/` (o a mano con *Run workflow*). Tests: `node --test workers/cron/index.test.mjs`.

| Secreto del repositorio | Qué es |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token de Cloudflare con *Account → Workers Scripts → Edit* en la cuenta ZaraMapa |
| `CRON_GITHUB_TOKEN` | Token fine-grained de GitHub, solo `TechECS/zaramapa-estado`, **Actions: Read and write** y nada más. El workflow lo guarda en el Worker como `GITHUB_TOKEN`. Caduca como máximo al año: apunta la fecha |

Si el Worker deja de lanzar el monitor, el panel lo dice arriba («el monitor lleva un rato sin datos nuevos»). Registros: Cloudflare → Workers → `zaramapa-estado-cron` → Logs.

## Marca
Colores, iconos, logo y favicon vienen de [TechECS/zaramapa-marca](https://github.com/TechECS/zaramapa-marca) y se copian en `site/marca/` y `site/img/` (lista y huellas en `marca.lock.json`). No se editan aquí: un cambio llega con un PR automático que espera confirmación, porque `main` publica el panel. El panel usa el tema `prod` (`data-env` en `site/index.html`).

## Probar en local
```sh
DATOS=/tmp/datos node scripts/comprobar.mjs
cd /tmp && python3 -m http.server 8001 &        # sirve /tmp/datos
cd site && python3 -m http.server 8000           # abre http://localhost:8000/?datos=http://localhost:8001/datos/
```
