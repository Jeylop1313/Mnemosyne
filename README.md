# Mnemosyne

App personal, simple, para aprender vocabulario en inglés. Pensada para usarla
al vuelo mientras ves un video en YouTube u otra app: escribís una palabra que
no conocías, el sistema la traduce y busca una frase real de ejemplo que la
use, y la deja guardada para repasarla después con repetición espaciada
(spaced repetition) **en contexto de la frase**, no como una tarjeta suelta.

No es un producto para publicar ni para otros usuarios: es de uso personal,
corre en tu máquina (o donde la despliegues) y guarda todo en un archivo
`data/db.json` local.

## Cómo correrla

```bash
npm install
npm start
```

Abrí `http://localhost:4173` en el navegador. En el celular podés "Agregar a
pantalla de inicio" para que quede como una app instalada (es una PWA) y la
abrís rápido en una ventana aparte mientras usás otra app.

## Cómo funciona

- **Agregar**: escribís una palabra en inglés. El servidor la traduce
  (API de MyMemory) y busca una frase de ejemplo real que la contenga, con su
  traducción (corpus de Tatoeba). Todo queda guardado como una tarjeta.
- **Repasar**: te muestra la frase de ejemplo con la palabra oculta, intentás
  recordar la traducción, y te calificás (de nuevo / difícil / bien / fácil).
  El intervalo hasta el próximo repaso se recalcula con una variante del
  algoritmo SM-2.
- **Observaciones**: un lugar para anotar, en el momento en que lo notás,
  cualquier cosa de la app que te gustaría que fuera distinta (un bug, una
  traducción rara, una función que falta). No se pierde: queda guardada para
  la próxima sesión de trabajo sobre el código.

## El MCP para que Claude la vaya mejorando

El repo incluye un servidor MCP (`mcp-server/index.js`), declarado en
`.mcp.json`, que expone estas herramientas sobre el mismo archivo de datos que
usa la app:

- `list_observations` — lista las observaciones pendientes (o todas).
- `resolve_observation` — marca una observación como resuelta, con un resumen
  de qué se cambió.
- `add_observation` — para que el propio asistente registre algo que nota al
  revisar el código.
- `get_app_summary` — cantidad de palabras, pendientes de repaso y
  observaciones abiertas, como contexto rápido.

Flujo de trabajo pensado:

1. Usás la app. Cuando notás algo, lo anotás en la pestaña "Observaciones".
2. Abrís este repositorio con Claude Code (el `.mcp.json` carga el servidor
   MCP automáticamente, vas a tener que aprobarlo la primera vez).
3. Le pedís algo como: *"Revisá las observaciones pendientes y mejorá la
   app"*. Claude usa `list_observations` para ver qué anotaste, hace los
   cambios en el código, y usa `resolve_observation` para dejar constancia de
   qué resolvió.

## Estructura

```
public/           frontend (PWA): index.html, app.js, style.css, manifest, service worker
server/server.js  servidor HTTP + API REST
lib/              lógica compartida: SM-2, acceso a datos, traducción/frases
mcp-server/       servidor MCP de observaciones
data/db.json      datos locales (no se versiona; se crea solo al primer uso)
```

## Notas / límites conocidos

- Traducción y frases de ejemplo requieren internet (APIs públicas gratuitas,
  sin API key: MyMemory y Tatoeba). Sin conexión, podés seguir repasando lo
  que ya tenés guardado, pero no agregar palabras nuevas.
- Pensada para un solo usuario. No tiene login ni es apta para exponerla en
  internet tal cual.
