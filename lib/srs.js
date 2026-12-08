const DAY_MS = 24 * 60 * 60 * 1000;

const GRADE_QUALITY = { again: 0, hard: 3, good: 4, easy: 5 };

function createCard() {
  return { ef: 2.5, interval: 0, reps: 0, due: Date.now() };
}

function review(card, grade) {
  const q = GRADE_QUALITY[grade];
  if (q === undefined) throw new Error(`grade invalida: ${grade}`);

  let { ef, interval, reps } = card;

  if (q < 3) {
    reps = 0;
    interval = 0;
  } else {
    ef = Math.max(1.3, ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 6;
    else interval = Math.round(interval * ef) || 1;
  }

  const due = Date.now() + (interval === 0 ? 10 * 60 * 1000 : interval * DAY_MS);
  return { ef, interval, reps, due };
}

module.exports = { createCard, review, GRADE_QUALITY };
