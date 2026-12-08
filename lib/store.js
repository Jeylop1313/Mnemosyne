const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

function load() {
  if (!fs.existsSync(DB_PATH)) {
    return { words: [], observations: [] };
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8').trim();
  if (!raw) return { words: [], observations: [] };
  return JSON.parse(raw);
}

function save(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function nextId(items) {
  return items.reduce((max, it) => Math.max(max, it.id), 0) + 1;
}

module.exports = { load, save, nextId, DB_PATH };
