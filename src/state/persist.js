// localStorage I/O for in-progress sessions and append-only history.
// Sessions are keyed by (subjectId, chapter) so multiple chapters within the
// same subject can be in progress simultaneously. History is per-subject and
// append-only.
//
// NOT persisted: the undo stack. Cross-reload undo isn't worth the storage.

const SCHEMA_VERSION = 1;

function chapterSlug(chapter) {
  return (
    (chapter ?? 'all')
      .toString()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'all'
  );
}

function sessionKey(subjectId, chapter) {
  return `riplet:subject:${subjectId}:session:${chapterSlug(chapter)}`;
}

function legacySessionKey(subjectId) {
  return `riplet:subject:${subjectId}:session`;
}

function historyKey(subjectId) {
  return `riplet:subject:${subjectId}:history`;
}

// =========================================================================
// Session
// =========================================================================

export function persistSession(subjectId, chapter, state) {
  if (!state || !subjectId) return;
  const blob = {
    schemaVersion: SCHEMA_VERSION,
    savedAt: Date.now(),
    state,
  };
  try {
    localStorage.setItem(sessionKey(subjectId, chapter), JSON.stringify(blob));
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[persist] could not write session:', e);
  }
}

export function loadSession(subjectId, chapter) {
  try {
    let raw = localStorage.getItem(sessionKey(subjectId, chapter));
    if (!raw) {
      // Backward-compat: try the legacy single-session-per-subject key. If
      // found and matches the requested chapter, migrate it forward.
      const legacy = localStorage.getItem(legacySessionKey(subjectId));
      if (!legacy) return null;
      const legacyBlob = JSON.parse(legacy);
      if (legacyBlob?.state?.chapter === chapter) {
        localStorage.setItem(sessionKey(subjectId, chapter), legacy);
        localStorage.removeItem(legacySessionKey(subjectId));
        raw = legacy;
      } else {
        return null;
      }
    }
    const blob = JSON.parse(raw);
    if (!blob || typeof blob !== 'object') return null;
    if (blob.schemaVersion !== SCHEMA_VERSION) {
      return null;
    }
    return blob.state ?? null;
  } catch {
    return null;
  }
}

export function clearSession(subjectId, chapter) {
  localStorage.removeItem(sessionKey(subjectId, chapter));
}

export function clearAllSessionsForSubject(subjectId) {
  const prefix = `riplet:subject:${subjectId}:session`;
  const keysToClear = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    if (key === prefix || key.startsWith(prefix + ':')) {
      keysToClear.push(key);
    }
  }
  for (const key of keysToClear) localStorage.removeItem(key);
}

export function listSessionsWithSummaries() {
  const out = [];
  // Newer per-(subject, chapter) keys.
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const m = key.match(/^riplet:subject:(.+):session:([^:]+)$/);
    if (!m) continue;
    const subjectId = m[1];
    try {
      const blob = JSON.parse(localStorage.getItem(key));
      if (!blob || blob.schemaVersion !== SCHEMA_VERSION) continue;
      const state = blob.state;
      if (!state) continue;
      out.push({
        subjectId,
        chapter: state.chapter,
        total: state.total,
        mastered: state.queue.filter((c) => c.stage === 'done').length,
        savedAt: blob.savedAt ?? null,
      });
    } catch {
      // skip malformed
    }
  }
  // Legacy single-session keys. Surface them so old data isn't orphaned.
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const m = key.match(/^riplet:subject:(.+):session$/);
    if (!m) continue;
    const subjectId = m[1];
    try {
      const blob = JSON.parse(localStorage.getItem(key));
      if (!blob || blob.schemaVersion !== SCHEMA_VERSION) continue;
      const state = blob.state;
      if (!state) continue;
      // Skip if the new-shape entry already covers this (subject, chapter).
      const exists = out.some((s) => s.subjectId === subjectId && s.chapter === state.chapter);
      if (exists) continue;
      out.push({
        subjectId,
        chapter: state.chapter,
        total: state.total,
        mastered: state.queue.filter((c) => c.stage === 'done').length,
        savedAt: blob.savedAt ?? null,
      });
    } catch {
      // skip malformed
    }
  }
  // Most recent first.
  return out.sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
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
