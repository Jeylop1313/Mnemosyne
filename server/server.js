const path = require('path');
const express = require('express');
const store = require('../lib/store');
const srs = require('../lib/srs');
const { lookupWord } = require('../lib/lookup');

const app = express();
const PORT = process.env.PORT || 4173;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/words', (req, res) => {
  const db = store.load();
  res.json(db.words);
});

app.get('/api/words/due', (req, res) => {
  const db = store.load();
  const now = Date.now();
  res.json(db.words.filter((w) => w.due <= now));
});

app.post('/api/words', async (req, res) => {
  const { word, from = 'en', to = 'es' } = req.body || {};
  if (!word || !word.trim()) {
    return res.status(400).json({ error: 'Falta la palabra' });
  }
  try {
    const looked = await lookupWord(word.trim(), from, to);
    const db = store.load();
    const card = srs.createCard();
    const entry = {
      id: store.nextId(db.words),
      word: word.trim(),
      from,
      to,
      translation: looked.translation,
      example: looked.example,
      exampleTranslation: looked.exampleTranslation,
      created: Date.now(),
      ...card,
    };
    db.words.push(entry);
    store.save(db);
    res.status(201).json(entry);
  } catch (err) {
    res.status(502).json({ error: `No se pudo traducir "${word}": ${err.message}` });
  }
});

app.post('/api/words/:id/review', (req, res) => {
  const id = Number(req.params.id);
  const { grade } = req.body || {};
  const db = store.load();
  const entry = db.words.find((w) => w.id === id);
  if (!entry) return res.status(404).json({ error: 'Palabra no encontrada' });
  try {
    const updated = srs.review(entry, grade);
    Object.assign(entry, updated);
    store.save(db);
    res.json(entry);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/words/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = store.load();
  db.words = db.words.filter((w) => w.id !== id);
  store.save(db);
  res.status(204).end();
});

app.get('/api/observations', (req, res) => {
  const db = store.load();
  res.json(db.observations);
});

app.post('/api/observations', (req, res) => {
  const { text } = req.body || {};
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'La observacion esta vacia' });
  }
  const db = store.load();
  const entry = {
    id: store.nextId(db.observations),
    text: text.trim(),
    createdAt: Date.now(),
    resolved: false,
    resolution: null,
    resolvedAt: null,
  };
  db.observations.push(entry);
  store.save(db);
  res.status(201).json(entry);
});

app.listen(PORT, () => {
  console.log(`mnemosyne corriendo en http://localhost:${PORT}`);
});
