const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');
const store = require('../lib/store');

const server = new Server(
  { name: 'mnemosyne-feedback', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

const TOOLS = [
  {
    name: 'list_observations',
    description:
      'Lista las observaciones que el usuario fue guardando desde la app mientras la usaba ' +
      '(bugs, cosas confusas, ideas de mejora). Usar al empezar a trabajar en el repo para ' +
      'saber que mejorar primero.',
    inputSchema: {
      type: 'object',
      properties: {
        only_open: {
          type: 'boolean',
          description: 'Si es true, devuelve solo las observaciones que aun no fueron resueltas. Default true.',
        },
      },
    },
  },
  {
    name: 'resolve_observation',
    description:
      'Marca una observacion como resuelta despues de haber hecho el cambio correspondiente en el codigo.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'id de la observacion' },
        resolution: { type: 'string', description: 'Resumen breve de que se cambio para resolverla' },
      },
      required: ['id', 'resolution'],
    },
  },
  {
    name: 'add_observation',
    description:
      'Agrega una observacion nueva (por ejemplo algo que el propio asistente nota al revisar el ' +
      'codigo, para que quede registrado junto con las del usuario).',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Texto de la observacion' },
      },
      required: ['text'],
    },
  },
  {
    name: 'get_app_summary',
    description:
      'Da un resumen rapido del estado de la app: cuantas palabras guardadas, cuantas estan ' +
      'pendientes de repaso hoy, y cuantas observaciones siguen abiertas.',
    inputSchema: { type: 'object', properties: {} },
  },
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  const db = store.load();

  if (name === 'list_observations') {
    const onlyOpen = args.only_open !== false;
    const list = onlyOpen ? db.observations.filter((o) => !o.resolved) : db.observations;
    return { content: [{ type: 'text', text: JSON.stringify(list, null, 2) }] };
  }

  if (name === 'resolve_observation') {
    const entry = db.observations.find((o) => o.id === args.id);
    if (!entry) {
      return { content: [{ type: 'text', text: `No existe una observacion con id ${args.id}` }], isError: true };
    }
    entry.resolved = true;
    entry.resolution = args.resolution;
    entry.resolvedAt = Date.now();
    store.save(db);
    return { content: [{ type: 'text', text: `Observacion ${args.id} marcada como resuelta.` }] };
  }

  if (name === 'add_observation') {
    const entry = {
      id: store.nextId(db.observations),
      text: args.text,
      createdAt: Date.now(),
      resolved: false,
      resolution: null,
      resolvedAt: null,
    };
    db.observations.push(entry);
    store.save(db);
    return { content: [{ type: 'text', text: `Observacion registrada con id ${entry.id}.` }] };
  }

  if (name === 'get_app_summary') {
    const now = Date.now();
    const summary = {
      total_words: db.words.length,
      due_for_review: db.words.filter((w) => w.due <= now).length,
      open_observations: db.observations.filter((o) => !o.resolved).length,
      recent_words: db.words.slice(-5).map((w) => w.word),
    };
    return { content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }] };
  }

  return { content: [{ type: 'text', text: `Herramienta desconocida: ${name}` }], isError: true };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
