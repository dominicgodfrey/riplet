// localStorage I/O for in-progress sessions and append-only history.
// Per-subject keys, one schema-versioned blob each. Migration switch lives
// in loadSession / loadHistory.
//
// NOT persisted: the undo stack. Cross-reload undo isn't worth the storage.

const SCHEMA_VERSION = 1;

function sessionKey(subjectId) {
  return `riplet:subject:${subjectId}:session`;
}

function historyKey(subjectId) {
  return `riplet:subject:${subjectId}:history`;
}

// =========================================================================
// Session
// =========================================================================

export function persistSession(subjectId, state) {
  if (!state || !subjectId) return;
  const blob = {
    schemaVersion: SCHEMA_VERSION,
    savedAt: Date.now(),
    state,
  };
  try {
    localStorage.setItem(sessionKey(subjectId), JSON.stringify(blob));
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[persist] could not write session:', e);
  }
}

export function loadSession(subjectId) {
  try {
    const raw = localStorage.getItem(sessionKey(subjectId));
    if (!raw) return null;
    const blob = JSON.parse(raw);
    if (!blob || typeof blob !== 'object') return null;
    if (blob.schemaVersion !== SCHEMA_VERSION) {
      // Future migrations live here. For now, discard.
      return null;
    }
    return blob.state ?? null;
  } catch {
    return null;
  }
}

export function clearSession(subjectId) {
  localStorage.removeItem(sessionKey(subjectId));
}

export function listSessionsWithSummaries() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const m = key.match(/^riplet:subject:(.+):session$/);
    if (!m) continue;
    const subjectId = m[1];
    const state = loadSession(subjectId);
    if (state) {
      out.push({
        subjectId,
        chapter: state.chapter,
        total: state.total,
        mastered: state.queue.filter((c) => c.stage === 'done').length,
        savedAt: state.savedAt ?? null,
      });
    }
  }
  return out;
}

// =========================================================================
// History (append-only, survives across sessions)
// =========================================================================

function readHistoryBlob(subjectId) {
  try {
    const raw = localStorage.getItem(historyKey(subjectId));
    if (!raw) return { schemaVersion: SCHEMA_VERSION, records: [] };
    const blob = JSON.parse(raw);
    if (!blob || typeof blob !== 'object' || !Array.isArray(blob.records)) {
      return { schemaVersion: SCHEMA_VERSION, records: [] };
    }
    return blob;
  } catch {
    return { schemaVersion: SCHEMA_VERSION, records: [] };
  }
}

export function appendHistory(subjectId, records) {
  if (!subjectId || !Array.isArray(records) || records.length === 0) return;
  const blob = readHistoryBlob(subjectId);
  blob.records = [...blob.records, ...records];
  try {
    localStorage.setItem(historyKey(subjectId), JSON.stringify(blob));
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[persist] could not write history:', e);
  }
}

export function clearHistory(subjectId) {
  localStorage.removeItem(historyKey(subjectId));
}
