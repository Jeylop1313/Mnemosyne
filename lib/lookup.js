const { toTatoebaCode } = require('./langs');

async function fetchJson(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} al llamar ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function translate(word, from, to) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${from}|${to}`;
  const data = await fetchJson(url);
  const text = data && data.responseData && data.responseData.translatedText;
  if (!text) throw new Error('La traduccion vino vacia');
  return text;
}

// Busca una frase de ejemplo real que contenga la palabra, con su traduccion,
// usando el corpus publico de Tatoeba.
async function findExampleSentence(word, from, to) {
  const tFrom = toTatoebaCode(from);
  const tTo = toTatoebaCode(to);
  const url = `https://tatoeba.org/${tTo}/api_v0/search?query=${encodeURIComponent(word)}&from=${tFrom}&to=${tTo}&orphans=no&unapproved=no&sort=relevance`;
  const data = await fetchJson(url);
  const results = (data && data.results) || [];
  for (const r of results) {
    const translations = (r.translations || []).flat();
    const match = translations.find((t) => t.lang === tTo && t.text);
    if (match) {
      return { example: r.text, exampleTranslation: match.text };
    }
  }
  return { example: null, exampleTranslation: null };
}

async function lookupWord(word, from, to) {
  const [translation, sentence] = await Promise.all([
    translate(word, from, to),
    findExampleSentence(word, from, to).catch(() => ({ example: null, exampleTranslation: null })),
  ]);
  return { translation, ...sentence };
}

module.exports = { lookupWord, translate, findExampleSentence };
