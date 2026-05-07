// Schema validation for v1 subject JSON. Used by the import dialog and the form
// editor — the same shape that's bundled in subjects/*.json, persisted under
// riplet:userSubjects, and downloaded as Export. Accepts both long-key and
// legacy short-key terms (t/d/c) so existing data ports cleanly.

const ALLOWED_SOURCES = new Set(['bundled', 'user', 'imported']);

function isString(x) {
  return typeof x === 'string';
}

function isNonEmptyString(x) {
  return typeof x === 'string' && x.trim().length > 0;
}

function normalizeTerm(raw, idx, errors) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push(`terms[${idx}]: must be an object`);
    return null;
  }

  const term = raw.term ?? raw.t;
  if (!isNonEmptyString(term)) {
    errors.push(`terms[${idx}]: missing "term" (or short-key "t")`);
    return null;
  }

  let definitions;
  if (Array.isArray(raw.definitions)) {
    definitions = raw.definitions.filter(isNonEmptyString);
  } else if (isNonEmptyString(raw.d)) {
    definitions = [raw.d];
  } else if (isNonEmptyString(raw.definition)) {
    definitions = [raw.definition];
  } else {
    definitions = [];
  }
  if (definitions.length === 0) {
    errors.push(`terms[${idx}] (${term}): needs at least one definition`);
    return null;
  }

  const category = raw.category ?? raw.c ?? '';
  if (!isString(category)) {
    errors.push(`terms[${idx}] (${term}): "category" must be a string`);
    return null;
  }

  return {
    id: typeof raw.id === 'number' ? raw.id : idx + 1,
    term: term.trim(),
    definitions: definitions.map((d) => d.trim()),
    category: category.trim(),
    tags: Array.isArray(raw.tags) ? raw.tags.filter(isString) : [],
    images: Array.isArray(raw.images) ? raw.images : [],
    aliases: Array.isArray(raw.aliases) ? raw.aliases.filter(isNonEmptyString) : [],
    notes: isString(raw.notes) ? raw.notes : '',
  };
}

export function validateSubject(raw) {
  const errors = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Top-level value must be an object'] };
  }

  if (!isNonEmptyString(raw.id)) {
    errors.push('"id" is required and must be a non-empty string');
  }
  if (!isNonEmptyString(raw.name)) {
    errors.push('"name" is required and must be a non-empty string');
  }
  if (!Array.isArray(raw.terms)) {
    errors.push('"terms" must be an array');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const normalizedTerms = [];
  raw.terms.forEach((rawTerm, idx) => {
    const t = normalizeTerm(rawTerm, idx, errors);
    if (t) normalizedTerms.push(t);
  });

  if (normalizedTerms.length === 0) {
    errors.push('Subject must contain at least one valid term');
  }

  // Detect duplicate term ids — assign fresh sequential ids if found.
  const seenIds = new Set();
  let needsRenumber = false;
  for (const t of normalizedTerms) {
    if (seenIds.has(t.id)) {
      needsRenumber = true;
      break;
    }
    seenIds.add(t.id);
  }
  if (needsRenumber) {
    normalizedTerms.forEach((t, i) => {
      t.id = i + 1;
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  // Compute categoriesOrder if missing — preserve insertion order from terms.
  let categoriesOrder;
  if (Array.isArray(raw.categoriesOrder)) {
    categoriesOrder = raw.categoriesOrder.filter(isNonEmptyString);
  } else {
    const seen = new Set();
    categoriesOrder = [];
    for (const t of normalizedTerms) {
      if (t.category && !seen.has(t.category)) {
        seen.add(t.category);
        categoriesOrder.push(t.category);
      }
    }
  }

  const source = ALLOWED_SOURCES.has(raw.source) ? raw.source : 'user';
  const today = new Date().toISOString().slice(0, 10);

  const normalized = {
    schemaVersion: 1,
    id: raw.id.trim(),
    name: raw.name.trim(),
    description: isString(raw.description) ? raw.description : '',
    createdAt: isString(raw.createdAt) ? raw.createdAt : today,
    updatedAt: isString(raw.updatedAt) ? raw.updatedAt : today,
    source,
    categoriesOrder,
    terms: normalizedTerms,
  };

  return { ok: true, normalized };
}
