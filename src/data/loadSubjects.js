// Subject discovery — merges bundled JSON files in /subjects with user
// subjects from localStorage. Both go through validateSubject so the rest of
// the app sees one canonical shape.

import { validateSubject } from './validateSubject.js';
import { loadUserSubjects } from './userSubjects.js';

// Eager glob: Vite inlines every matched file at build time. New file ->
// restart dev server -> appears here. Path is project-root-relative.
const bundledModules = import.meta.glob('/subjects/*.json', { eager: true });

function loadBundledSubjects() {
  const out = [];
  for (const [path, mod] of Object.entries(bundledModules)) {
    const raw = mod?.default ?? mod;
    const result = validateSubject({ ...raw, source: 'bundled' });
    if (result.ok) {
      out.push(result.normalized);
    } else {
      // eslint-disable-next-line no-console
      console.warn(`[loadSubjects] skipping invalid bundled subject ${path}:`, result.errors);
    }
  }
  return out;
}

export function loadAllSubjects() {
  const bundled = loadBundledSubjects();
  const user = loadUserSubjects();

  // If a user subject and bundled subject share an id, the user copy wins
  // (a forked / edited version of a bundled subject). This is intentional —
  // bundled subjects are read-only, but a duplicate that happens to retain
  // the same id should still display as the user version.
  const seen = new Set();
  const out = [];
  for (const s of user) {
    seen.add(s.id);
    out.push(s);
  }
  for (const s of bundled) {
    if (!seen.has(s.id)) out.push(s);
  }
  return out;
}

export function getBundledIds() {
  return new Set(loadBundledSubjects().map((s) => s.id));
}

export function getAllSubjectIds() {
  return new Set(loadAllSubjects().map((s) => s.id));
}
