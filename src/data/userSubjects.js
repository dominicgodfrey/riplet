// CRUD over user-created subjects, stored in localStorage as a single
// `riplet:userSubjects` blob. Bundled subjects (subjects/*.json) are NOT
// touched here — those are read by loadSubjects.js.

import { validateSubject } from './validateSubject.js';
import { clearAllSessionsForSubject, clearHistory } from '../state/persist.js';

const KEY = 'riplet:userSubjects';
const SCHEMA_VERSION = 1;

function emptyStore() {
  return { schemaVersion: SCHEMA_VERSION, subjects: [] };
}

function readStore() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.subjects)) {
      return emptyStore();
    }
    return parsed;
  } catch {
    return emptyStore();
  }
}

function writeStore(store) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

export function loadUserSubjects() {
  const store = readStore();
  const out = [];
  for (const raw of store.subjects) {
    const result = validateSubject({ ...raw, source: raw.source ?? 'user' });
    if (result.ok) out.push(result.normalized);
  }
  return out;
}

export function getUserSubject(id) {
  return loadUserSubjects().find((s) => s.id === id) ?? null;
}

export function saveUserSubject(subject) {
  const result = validateSubject({ ...subject, source: subject.source ?? 'user' });
  if (!result.ok) {
    throw new Error('Invalid subject: ' + result.errors.join('; '));
  }
  const today = new Date().toISOString().slice(0, 10);
  const normalized = { ...result.normalized, updatedAt: today };

  const store = readStore();
  const idx = store.subjects.findIndex((s) => s.id === normalized.id);
  if (idx >= 0) {
    store.subjects[idx] = normalized;
  } else {
    store.subjects.push(normalized);
  }
  writeStore(store);
  return normalized;
}

export function deleteUserSubject(id) {
  const store = readStore();
  const before = store.subjects.length;
  store.subjects = store.subjects.filter((s) => s.id !== id);
  if (store.subjects.length !== before) {
    writeStore(store);
  }
  // Also clear all per-(subject, chapter) session blobs and the history.
  clearAllSessionsForSubject(id);
  clearHistory(id);
}

const SLUG_RE = /[^a-z0-9]+/g;

export function slugify(name) {
  return (
    (name || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(SLUG_RE, '-')
      .replace(/^-+|-+$/g, '') || 'subject'
  );
}

function randomSuffix(len = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateSubjectId(name, takenIds) {
  const base = slugify(name);
  if (!takenIds.has(base)) return base;
  for (let i = 0; i < 10; i++) {
    const candidate = `${base}-${randomSuffix(4)}`;
    if (!takenIds.has(candidate)) return candidate;
  }
  return `${base}-${randomSuffix(8)}`;
}

// Build an empty subject scaffold for the editor.
export function emptySubject(takenIds) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: generateSubjectId('new-subject', takenIds),
    name: '',
    description: '',
    createdAt: today,
    updatedAt: today,
    source: 'user',
    categoriesOrder: [],
    terms: [],
  };
}

// Duplicate a bundled (or any) subject as a new user subject. Mutates id +
// source + timestamps; preserves terms and categories.
export function duplicateAsUserSubject(subject, takenIds) {
  const today = new Date().toISOString().slice(0, 10);
  const baseId = subject.id ? `${subject.id}-copy` : 'subject-copy';
  let newId = baseId;
  if (takenIds.has(newId)) {
    newId = generateSubjectId(baseId, takenIds);
  }
  return {
    ...subject,
    id: newId,
    name: subject.name ? `${subject.name} (copy)` : 'Subject (copy)',
    source: 'user',
    createdAt: today,
    updatedAt: today,
  };
}
