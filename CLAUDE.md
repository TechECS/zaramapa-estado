# Reglas de zaramapa-estado

Para Claude y para cualquier persona que trabaje en el repositorio. Este repositorio guarda el monitor de estado de ZaraMapa: el panel público en GitHub Pages (`site/`), la comprobación (`scripts/`) y su reloj, el Worker `zaramapa-estado-cron` (`workers/cron/`). Cómo funciona cada pieza: README.

## Flujo
1. Rama desde `main` con prefijo `feat/`, `fix/`, `style/`, `docs/` o `chore/`.
2. Commits en Conventional Commits y en español: `tipo(ámbito): descripción`. El título del PR es el del commit principal.
3. PR contra `main`, fusionado con squash. `main` publica el panel y el Worker, así que **no se fusiona sin que la persona responsable (TechECS, GitHub `aabadmo4`) lo pida o lo confirme tras preguntarle**.

## Marca
- La guía es la de ZaraMapa, en `TechECS/ZaraMapa`: `marca/zaramapa-identidad.png` (qué recursos hay) y `marca/NORMAS.md` (cuándo usar cada uno: función de cada color, combinaciones AA, escalas de estado, iconos por familia y colores de cada entorno). Las normas no se copian aquí: se siguen desde allí, y un cambio de marca se hace primero en ZaraMapa.
- Paleta: `#E05A36`, `#1D233D`, `#F7C06D`, `#FCF7F2`, `#8ECAE6`. Bricolage Grotesque en títulos, Inter en el resto. Solo colores de la guía; un color nuevo se añade primero a la guía.
- Estados del panel: es un estado de salud técnica, con la escala de `NORMAS.md` (apartado 4): azul cielo «normal», amarillo «contingencia o aviso», naranja «caída, error o bloqueo». Nunca solo con color: siempre con texto o icono.
- Iconos: solo los glifos de `public/assets/iconos.js` de ZaraMapa, copiados tal cual (como hace `site/app.js`); nunca emojis sueltos ni imágenes externas.
- Logo y favicon: los de `marca/logo/` de ZaraMapa (`site/img/`).

## Antes de terminar
- `node --test scripts/reglas.test.mjs` y `node --test workers/cron/index.test.mjs` sin errores.
- Si cambia el panel: revisarlo a unos 412 px sin errores en consola.
- El panel es público: no enseña IP ni tipo de acceso de pruebas ni de la web previa (eso va al backoffice).
