const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.tab-panel');

function activateTab(name) {
  tabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  panels.forEach((p) => p.classList.toggle('active', p.id === `tab-${name}`));
  if (name === 'add') loadWords();
  if (name === 'review') loadNextReview();
  if (name === 'feedback') loadObservations();
}

tabs.forEach((t) => t.addEventListener('click', () => activateTab(t.dataset.tab)));

async function api(path, options) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error((body && body.error) || `Error ${res.status}`);
  return body;
}

// --- Agregar palabra ---

const addForm = document.getElementById('addForm');
const wordInput = document.getElementById('wordInput');
const addStatus = document.getElementById('addStatus');
const addPreview = document.getElementById('addPreview');
const wordList = document.getElementById('wordList');

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const word = wordInput.value.trim();
  if (!word) return;
  addStatus.textContent = 'Traduciendo...';
  addPreview.classList.add('hidden');
  try {
    const entry = await api('/words', { method: 'POST', body: JSON.stringify({ word, from: 'en', to: 'es' }) });
    addStatus.textContent = 'Guardada.';
    addPreview.classList.remove('hidden');
    addPreview.innerHTML = `
      <p><strong>${entry.word}</strong> &rarr; ${entry.translation}</p>
      ${entry.example ? `<p><em>${entry.example}</em></p><p>${entry.exampleTranslation || ''}</p>` : '<p>(sin frase de ejemplo por ahora)</p>'}
    `;
    wordInput.value = '';
    loadWords();
  } catch (err) {
    addStatus.textContent = err.message;
  }
});

async function loadWords() {
  const words = await api('/words');
  wordList.innerHTML = words
    .slice()
    .reverse()
    .map((w) => `<li><span class="w">${w.word}</span><span class="t">${w.translation}</span></li>`)
    .join('');
  const due = words.filter((w) => w.due <= Date.now()).length;
  document.getElementById('dueBadge').textContent = due > 0 ? due : '';
}

// --- Repaso ---

const reviewEmpty = document.getElementById('reviewEmpty');
const reviewCard = document.getElementById('reviewCard');
const reviewAnswer = document.getElementById('reviewAnswer');
let currentReview = null;

async function loadNextReview() {
  const due = await api('/words/due');
  if (due.length === 0) {
    reviewEmpty.classList.remove('hidden');
    reviewCard.classList.add('hidden');
    return;
  }
  currentReview = due[0];
  reviewEmpty.classList.add('hidden');
  reviewCard.classList.remove('hidden');
  reviewAnswer.classList.add('hidden');

  const sentence = currentReview.example;
  if (sentence) {
    const re = new RegExp(`\\b${currentReview.word}\\b`, 'i');
    document.getElementById('reviewSentence').innerHTML = sentence.replace(re, '____');
  } else {
    document.getElementById('reviewSentence').textContent = `(sin frase) ${currentReview.word}`;
  }
  document.getElementById('reviewWord').textContent = currentReview.word;
  document.getElementById('reviewTranslation').textContent = currentReview.translation;
  document.getElementById('reviewSentenceTranslation').textContent = currentReview.exampleTranslation || '';
}

document.getElementById('revealBtn').addEventListener('click', () => {
  reviewAnswer.classList.remove('hidden');
});

document.querySelectorAll('.grades button').forEach((btn) => {
  btn.addEventListener('click', async () => {
    if (!currentReview) return;
    await api(`/words/${currentReview.id}/review`, {
      method: 'POST',
      body: JSON.stringify({ grade: btn.dataset.grade }),
    });
    loadNextReview();
  });
});

// --- Observaciones ---

const feedbackForm = document.getElementById('feedbackForm');
const feedbackInput = document.getElementById('feedbackInput');
const feedbackList = document.getElementById('feedbackList');

feedbackForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = feedbackInput.value.trim();
  if (!text) return;
  await api('/observations', { method: 'POST', body: JSON.stringify({ text }) });
  feedbackInput.value = '';
  loadObservations();
});

async function loadObservations() {
  const items = await api('/observations');
  feedbackList.innerHTML = items
    .slice()
    .reverse()
    .map((o) => `
      <li class="${o.resolved ? 'resolved' : ''}">
        <span>${o.text}</span>
        <span class="meta">${new Date(o.createdAt).toLocaleString()}${o.resolved ? ' · resuelta' : ''}</span>
        ${o.resolution ? `<span class="resolution">${o.resolution}</span>` : ''}
      </li>
    `)
    .join('');
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

loadWords();
