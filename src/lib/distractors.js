// Pick MC distractors from a subject's term pool. Prefers same-category terms
// (more challenging) but allows cross-category to keep MC interesting on small
// chapters. Ported from psych_quiz.jsx with the global ALL_TERMS replaced by
// a passed-in subject.
import { shuffleArr } from './shuffle.js';

export function pickDistractors(correct, subject, count = 3) {
  const allTerms = subject.terms;
  const sameCategory = allTerms.filter(
    (x) => x.category === correct.category && x.id !== correct.id,
  );
  const otherCategory = allTerms.filter((x) => x.category !== correct.category);

  // Pool is same-category preferred, padded with other-category. Shuffle the
  // pool before slicing so picks vary between cards.
  const pool = shuffleArr(sameCategory)
    .slice(0, 2)
    .concat(shuffleArr(otherCategory).slice(0, 4));

  return shuffleArr(pool).slice(0, count);
}
