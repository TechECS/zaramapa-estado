# Estado de ZaraMapa

Panel que muestra, casi en tiempo real, si funcionan las webs de ZaraMapa y si están en modo **CONTINGENCIA** (servidas desde el espejo de Netlify por los bloqueos de LaLiga a Cloudflare), con su historial.

| Qué | Dónde |
|---|---|
| Producción | https://www.zaramapa.es |
| Pruebas | https://zgz.techecs.eu |
| Espejos de Netlify | https://zaramapa.netlify.app · https://dev-zaramapa.netlify.app |

La contingencia en sí vive en [TechECS/ZaraMapa](https://github.com/TechECS/ZaraMapa) (README, «Contingencia de LaLiga»). Este repositorio solo la observa: no toca DNS ni Netlify y no necesita secretos.

## Cómo funciona
| Pieza | Qué hace |
|---|---|
| `.github/workflows/comprobar.yml` | Cada 5 min (y a mano con *Run workflow*) ejecuta `scripts/comprobar.mjs` y guarda el resultado en la rama `datos` |
| `scripts/comprobar.mjs` | Para cada web: DNS (CNAME e IP), petición HTTPS (código, tiempo, cabeceras y `<meta name="zm-plataforma">`). Para cada espejo: si sirve la copia de ZaraMapa o si Netlify lo ha pausado («Site not available», créditos agotados). Lee las IP bloqueadas de [hayahora.futbol](https://hayahora.futbol) |
| `scripts/reglas.mjs` | Las reglas, sin red. Tests: `node --test scripts/reglas.test.mjs` |
| Rama `datos` | `estado.json` (última comprobación), `historial/AAAA-MM.json` (una entrada por comprobación), `eventos.json` (solo los cambios). Es un único commit que se reemplaza en cada ejecución: el historial está en los archivos |
| `site/` + `.github/workflows/pages.yml` | El panel, en GitHub Pages. Lee la rama `datos` de raw.githubusercontent.com (caché de hasta 5 min) y se refresca solo cada minuto |

### Estados
| Web | Significa |
|---|---|
| Normal | Se sirve desde Cloudflare Pages y responde |
| CONTINGENCIA | Se sirve desde Netlify (el CNAME apunta a `*.netlify.app` o la web lleva `zm-plataforma=netlify`) y responde |
| Error HTTP | Responde con 4xx o 5xx |
| Caída | No responde |

| Espejo | Significa |
|---|---|
| Funciona | Responde y sirve la copia de ZaraMapa |
| Sin créditos | Netlify muestra «Site not available» (pausado por agotar los créditos del mes) |
| No funciona | No responde, da error o no sirve la copia |

### Avisos
Cada alerta activa (web caída o con error, web en CONTINGENCIA, espejo sin créditos o que no funciona) abre una issue con la etiqueta `alerta`, y se cierra sola cuando se resuelve. Para recibirlas en el correo o en la app de GitHub basta con seguir el repositorio (*Watch*).

### «Desde tu conexión»
Además, el panel comprueba en directo desde el navegador de quien lo mira: pregunta a `cloudflare-dns.com` (o `dns.google`) a dónde apunta cada dominio y si su conexión consigue abrir la web. El monitor de Actions corre fuera de España y no ve los bloqueos de los operadores; esto sí, si se abre desde una conexión española.

## Límites
- El `schedule` de GitHub puede retrasarse o saltarse ejecuciones (ya pasó en ZaraMapa, por eso allí existe el Worker `zaramapa-cron`). Si hace falta más regularidad, ese Worker puede lanzar también `comprobar.yml` de este repositorio.
- GitHub desactiva los `schedule` de un repositorio público tras 60 días sin actividad: si pasa, se reactiva en *Actions*.

## Probar en local
```sh
DATOS=/tmp/datos node scripts/comprobar.mjs
cd /tmp && python3 -m http.server 8001 &        # sirve /tmp/datos
cd site && python3 -m http.server 8000           # abre http://localhost:8000/?datos=http://localhost:8001/datos/
```
