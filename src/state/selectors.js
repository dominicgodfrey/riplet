// Pure derivations from session state. Keeps reducer simple — these aren't
// stored, just computed.

export function getMastered(state) {
  return state.queue.filter((c) => c.stage === 'done').length;
}

export function getRemaining(state) {
  return state.queue.filter((c) => c.stage !== 'done').length;
}

export function getMcCount(state) {
  return state.queue.filter((c) => c.stage === 'mc').length;
}

export function getSaCount(state) {
  return state.queue.filter((c) => c.stage === 'sa').length;
}

export function getAnsweredCount(state) {
  return state.history.length;
}

// Streak = number of consecutive correct verdicts ending at the most recent
// answered card. If the current card has a verdict (not yet committed to
// history), include it.
export function getStreak(state) {
  let s = 0;
  if (state.verdict && state.verdict.correct !== null) {
    if (!state.verdict.correct) return 0;
    s = 1;
  }
  for (let i = state.history.length - 1; i >= 0; i--) {
    if (state.history[i].correct) s++;
    else break;
  }
  return s;
}

export function getProgressPct(state) {
  const total = state.total || 0;
  if (total === 0) return 0;
  return Math.round((getMastered(state) / total) * 100);
}

export function getCurrentCard(state) {
  return state.queue[state.currentIndex] ?? null;
}

export function isBackEnabled(undo) {
  return undo.snapshots.length > 0;
}
