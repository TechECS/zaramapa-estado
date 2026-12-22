# Reglas de zaramapa-estado

Para Claude y para cualquier persona que trabaje en el repositorio. Este repositorio guarda el monitor de estado de ZaraMapa: el panel público en GitHub Pages (`site/`), la comprobación (`scripts/`) y su reloj, el Worker `zaramapa-estado-cron` (`workers/cron/`). Cómo funciona cada pieza: README.

## Flujo
1. Rama desde `main` con prefijo `feat/`, `fix/`, `style/`, `docs/` o `chore/`.
2. Commits en Conventional Commits y en español: `tipo(ámbito): descripción`. El título del PR es el del commit principal.
3. PR contra `main`, fusionado con squash. `main` publica el panel y el Worker, así que **no se fusiona sin que la persona responsable (TechECS, GitHub `aabadmo4`) lo pida o lo confirme tras preguntarle**.
4. Todos los repositorios de ZaraMapa, también los nuevos, llevan `.github/workflows/borrar-ramas-fusionadas.yml`: al fusionar un PR borra su rama, salvo `main`, `master` y `develop` (aquí tampoco `datos`).

## Marca
- La marca vive en `TechECS/zaramapa-marca`: `brand/zaramapa-identidad.png` (qué recursos hay) y `brand/brand-guide.md` (cuándo usar cada uno: función de cada color, combinaciones AA, escalas de estado, iconos por familia y tema de cada entorno). Un cambio de marca se hace allí y llega aquí con un PR automático.
- Los archivos de `marca.lock.json` (`site/marca/`, `site/img/`) son copias y no se editan aquí. Los colores se usan con las variables de `site/marca/tokens.css`.
- Paleta: `#E05A36`, `#1D233D`, `#F7C06D`, `#FCF7F2`, `#8ECAE6`. Bricolage Grotesque en títulos, Inter en el resto. Solo colores de la guía; un color nuevo se añade primero a la guía.
- Colores del panel: marino y blanco para todo, también para lo normal. El color solo avisa: amarillo «contingencia o aviso», naranja «caída, error o bloqueo» (excepción de `brand-guide.md`, apartado 4). Nunca solo con color: siempre con texto o icono.
- Iconos: solo los glifos de `site/marca/iconos.js`; nunca emojis sueltos ni imágenes externas.

## Antes de terminar
- `node --test scripts/reglas.test.mjs`, `node --test scripts/marca-copia.test.mjs` y `node --test workers/cron/index.test.mjs` sin errores.
- Si cambia el panel: revisarlo a unos 412 px sin errores en consola.
- El panel es público: no enseña IP ni tipo de acceso de pruebas ni de la web previa (eso va al backoffice).
