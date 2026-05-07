// Exact-match grading for short-answer responses. v1 has NO AI grading — if
// the input doesn't exactly match any of the term's definitions or aliases
// (after trim + case fold), the UI falls back to user self-grading.
//
// Future: add a `gradeWithAi(input, term, settings)` async function here that
// calls /api/grade (the local proxy in server/). The verdict.mode field
// already supports 'auto-exact' | 'self-graded' | 'ai-graded'.

function normalize(s) {
  return (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function exactMatchGrade(input, term) {
  const candidate = normalize(input);
  if (!candidate) return false;
  const accepted = [...(term.definitions ?? []), ...(term.aliases ?? [])]
    .map(normalize)
    .filter(Boolean);
  return accepted.includes(candidate);
}
