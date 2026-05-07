// Quiz session reducer. Mutations to in-progress quiz state happen here and
// here only — every user action (MC click, SA submit, override, advance) is
// an enumerable Action, which makes Back-1 (snapshot pop) trivial to implement
// in the reducerWithUndo wrapper.
//
// Stats that can be derived (mastered, streak, answeredCount, remaining) live
// in selectors.js, not in state. Keeps the reducer simple.

import { shuffleArr } from '../lib/shuffle.js';
import { pickDistractors } from '../lib/distractors.js';
import { exactMatchGrade } from '../lib/grading.js';

const SCHEMA_VERSION = 1;

function termById(subject, id) {
  return subject.terms.find((t) => t.id === id) ?? null;
}

function buildQueue(subject, chapter) {
  const pool =
    chapter === 'All'
      ? subject.terms
      : subject.terms.filter((t) => t.category === chapter);
  return shuffleArr(pool).map((t) => ({ termId: t.id, stage: 'mc' }));
}

function computeMcOptions(currentTerm, subject) {
  const distractors = pickDistractors(currentTerm, subject);
  const opts = shuffleArr([currentTerm, ...distractors]);
  return opts.map((o) => o.id);
}

function nextNonDoneIndex(queue, fromIndex) {
  if (queue.every((c) => c.stage === 'done')) return -1;
  for (let offset = 1; offset <= queue.length; offset++) {
    const idx = (fromIndex + offset) % queue.length;
    if (queue[idx].stage !== 'done') return idx;
  }
  return -1;
}

export function initSession(subject, chapter) {
  const queue = buildQueue(subject, chapter);
  if (queue.length === 0) return null;
  const firstTerm = termById(subject, queue[0].termId);
  return {
    schemaVersion: SCHEMA_VERSION,
    subjectId: subject.id,
    chapter,
    queue,
    currentIndex: 0,
    mcOptions: computeMcOptions(firstTerm, subject),
    selectedMcId: null,
    saInput: '',
    verdict: null,
    total: queue.length,
    history: [],
    pendingCheckpointAnswers: [],
    view: 'quiz',
  };
}

// =========================================================================
// Reducer
// =========================================================================

function selectMc(state, subject, action) {
  if (state.verdict) return state;
  const currentCard = state.queue[state.currentIndex];
  if (!currentCard) return state;
  const correct = action.termId === currentCard.termId;
  return {
    ...state,
    selectedMcId: action.termId,
    verdict: {
      correct,
      originalCorrect: correct,
      mode: 'auto-exact',
      revealed: true,
      overridden: false,
    },
  };
}

function typeSa(state, action) {
  if (state.verdict) return state;
  return { ...state, saInput: action.text };
}

function submitSa(state, subject) {
  if (state.verdict) return state;
  const currentCard = state.queue[state.currentIndex];
  const term = termById(subject, currentCard.termId);
  if (!term) return state;
  const matched = exactMatchGrade(state.saInput, term);
  if (matched) {
    return {
      ...state,
      verdict: {
        correct: true,
        originalCorrect: true,
        mode: 'auto-exact',
        revealed: true,
        overridden: false,
      },
    };
  }
  // No exact match — reveal the definition and prompt user to self-grade.
  return {
    ...state,
    verdict: {
      correct: null,
      originalCorrect: null,
      mode: 'self-graded',
      revealed: true,
      overridden: false,
    },
  };
}

function selfGradeSa(state, action) {
  if (!state.verdict) return state;
  if (state.verdict.correct !== null) return state; // already graded
  return {
    ...state,
    verdict: {
      ...state.verdict,
      correct: action.correct,
      originalCorrect: action.correct,
    },
  };
}

function overrideVerdict(state) {
  if (!state.verdict) return state;
  if (state.verdict.overridden) return state;
  if (state.verdict.correct === null) return state; // self-grade hasn't been chosen yet
  return {
    ...state,
    verdict: {
      ...state.verdict,
      correct: !state.verdict.correct,
      overridden: true,
    },
  };
}

function advance(state, subject) {
  if (!state.verdict) return state;
  if (state.verdict.correct === null) return state; // self-grade still pending

  const currentCard = state.queue[state.currentIndex];
  const term = termById(subject, currentCard.termId);
  const stageNow = currentCard.stage;
  const finalCorrect = state.verdict.correct;

  // Decide the new stage for the current card.
  let newStage;
  if (stageNow === 'mc') {
    newStage = finalCorrect ? 'sa' : 'mc';
  } else {
    newStage = finalCorrect ? 'done' : 'mc';
  }
  const newQueue = state.queue.map((c, i) =>
    i === state.currentIndex ? { ...c, stage: newStage } : c,
  );

  // userAnswer string for the audit log.
  let userAnswer = '';
  if (stageNow === 'mc') {
    const picked = termById(subject, state.selectedMcId);
    userAnswer = picked ? picked.term : '';
  } else {
    userAnswer = state.saInput;
  }

  const record = {
    termId: term?.id ?? currentCard.termId,
    stage: stageNow,
    correct: finalCorrect,
    originalCorrect: state.verdict.originalCorrect,
    userAnswer,
    timestamp: Date.now(),
  };
  const newHistory = [...state.history, record];

  // Pick the next card.
  const nextIdx = nextNonDoneIndex(newQueue, state.currentIndex);
  if (nextIdx === -1) {
    return {
      ...state,
      queue: newQueue,
      history: newHistory,
      verdict: null,
      selectedMcId: null,
      saInput: '',
      view: 'done',
    };
  }

  const nextCard = newQueue[nextIdx];
  const nextTerm = termById(subject, nextCard.termId);
  const newMcOptions =
    nextCard.stage === 'mc' && nextTerm ? computeMcOptions(nextTerm, subject) : [];

  // Checkpoint fires every 10th answer. Done supersedes checkpoint.
  let view = 'quiz';
  let pendingCheckpointAnswers = state.pendingCheckpointAnswers;
  if (newHistory.length > 0 && newHistory.length % 10 === 0) {
    view = 'checkpoint';
    pendingCheckpointAnswers = newHistory.slice(-10);
  }

  return {
    ...state,
    queue: newQueue,
    currentIndex: nextIdx,
    mcOptions: newMcOptions,
    selectedMcId: null,
    saInput: '',
    verdict: null,
    history: newHistory,
    pendingCheckpointAnswers,
    view,
  };
}

function continueFromCheckpoint(state) {
  if (state.view !== 'checkpoint') return state;
  return { ...state, view: 'quiz', pendingCheckpointAnswers: [] };
}

export function sessionReducer(state, action) {
  switch (action.type) {
    case 'SELECT_MC':
      return selectMc(state, action.subject, action);
    case 'TYPE_SA':
      return typeSa(state, action);
    case 'SUBMIT_SA':
      return submitSa(state, action.subject);
    case 'SELF_GRADE_SA':
      return selfGradeSa(state, action);
    case 'OVERRIDE_VERDICT':
      return overrideVerdict(state);
    case 'ADVANCE':
      return advance(state, action.subject);
    case 'CONTINUE_FROM_CHECKPOINT':
      return continueFromCheckpoint(state);
    default:
      return state;
  }
}

// =========================================================================
// Reducer + undo wrapper
// =========================================================================

const UNDO_CAP = 50;

export function initWithUndo(state) {
  return { state, undo: { snapshots: [] } };
}

export function reducerWithUndo(prev, action) {
  if (action.type === 'BACK_ONE') {
    const snap = prev.undo.snapshots.at(-1);
    if (!snap) return prev;
    return { state: snap, undo: { snapshots: prev.undo.snapshots.slice(0, -1) } };
  }
  const next = sessionReducer(prev.state, action);
  // Only ADVANCE and CONTINUE_FROM_CHECKPOINT push snapshots — the entire
  // "see card -> answer -> verdict -> advance" cycle is one atomic step.
  const shouldSnapshot =
    action.type === 'ADVANCE' || action.type === 'CONTINUE_FROM_CHECKPOINT';
  return {
    state: next,
    undo: shouldSnapshot
      ? { snapshots: [...prev.undo.snapshots, prev.state].slice(-UNDO_CAP) }
      : prev.undo,
  };
}
