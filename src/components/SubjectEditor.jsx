import { useMemo, useState } from 'react';
import { validateSubject } from '../data/validateSubject.js';
import { deleteUserSubject, generateSubjectId, slugify } from '../data/userSubjects.js';
import TermEditor from './TermEditor.jsx';

function nextTermId(terms) {
  let max = 0;
  for (const t of terms) {
    if (typeof t.id === 'number' && t.id > max) max = t.id;
  }
  return max + 1;
}

export default function SubjectEditor({ initialSubject, existingIds, onSave, onCancel, onDelete }) {
  const [subject, setSubject] = useState(initialSubject);
  const [newCategory, setNewCategory] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState('');
  const [errors, setErrors] = useState([]);

  const isExisting = existingIds.has(initialSubject.id) && initialSubject.source !== 'bundled';
  // The subject is "fresh" if it doesn't yet exist in storage (new or just-duplicated bundled)
  const isFresh = !isExisting;

  function update(patch) {
    setSubject((s) => ({ ...s, ...patch }));
  }

  function updateName(name) {
    setSubject((s) => {
      const newPatch = { name };
      if (isFresh) {
        const taken = new Set(existingIds);
        taken.delete(s.id); // allow keeping current id if user is editing fresh subject
        newPatch.id = generateSubjectId(name || 'subject', taken);
      }
      return { ...s, ...newPatch };
    });
  }

  function addCategory() {
    const name = newCategory.trim();
    if (!name) return;
    if (subject.categoriesOrder.includes(name)) {
      setNewCategory('');
      return;
    }
    update({ categoriesOrder: [...subject.categoriesOrder, name] });
    setNewCategory('');
  }

  function removeCategory(cat) {
    update({
      categoriesOrder: subject.categoriesOrder.filter((c) => c !== cat),
      // Strip removed category from terms — set to empty string.
      terms: subject.terms.map((t) => (t.category === cat ? { ...t, category: '' } : t)),
    });
  }

  function addTerm() {
    const id = nextTermId(subject.terms);
    update({
      terms: [
        ...subject.terms,
        {
          id,
          term: '',
          definitions: [''],
          category: subject.categoriesOrder[0] ?? '',
          tags: [],
          images: [],
          aliases: [],
          notes: '',
        },
      ],
    });
  }

  function updateTerm(idx, next) {
    update({ terms: subject.terms.map((t, i) => (i === idx ? next : t)) });
  }

  function removeTerm(idx) {
    update({ terms: subject.terms.filter((_, i) => i !== idx) });
  }

  function handleSave() {
    const result = validateSubject(subject);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors([]);
    onSave(result.normalized);
  }

  function handleDelete() {
    if (deleteTyped.trim() !== subject.name.trim()) return;
    deleteUserSubject(subject.id);
    onDelete?.();
  }

  // Per-term inline errors derived from the validation errors list.
  const perTermErrors = useMemo(() => {
    const map = new Map();
    for (const e of errors) {
      const m = e.match(/^terms\[(\d+)\]/);
      if (m) map.set(Number(m[1]), e);
    }
    return map;
  }, [errors]);

  const topLevelErrors = errors.filter((e) => !e.startsWith('terms['));

  return (
    <div style={{ maxWidth: 720, width: '100%', padding: '1rem 0' }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <h1 style={{ fontSize: 22, fontWeight: 500, margin: 0, color: 'var(--color-text-primary)' }}>
          {isFresh ? 'New subject' : `Edit: ${subject.name || '(unnamed)'}`}
        </h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onCancel} style={btnGhost}>
            Cancel
          </button>
          <button onClick={handleSave} style={btnPrimary}>
            Save
          </button>
        </div>
      </header>

      {topLevelErrors.length > 0 && (
        <ErrorPanel errors={topLevelErrors} />
      )}

      <Section title="Subject details">
        <Field label="Name">
          <input
            type="text"
            value={subject.name}
            onChange={(e) => updateName(e.target.value)}
            placeholder="e.g. Biology Chapter 4"
            style={textInputStyle}
          />
        </Field>
        <Field label="Description (optional)">
          <textarea
            value={subject.description}
            onChange={(e) => update({ description: e.target.value })}
            placeholder="A short summary"
            rows={2}
            style={{ ...textInputStyle, minHeight: 50, resize: 'vertical', lineHeight: 1.5 }}
          />
        </Field>
        <Field label="ID (slug)">
          {showAdvanced ? (
            <input
              type="text"
              value={subject.id}
              onChange={(e) => update({ id: slugify(e.target.value) })}
              style={textInputStyle}
            />
          ) : (
            <p style={{ fontSize: 13, color: 'var(--color-text-tertiary)', margin: 0 }}>
              <code>{subject.id}</code>{' '}
              <button
                onClick={() => setShowAdvanced(true)}
                style={{
                  marginLeft: 6,
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-text-info)',
                  fontSize: 12,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                edit
              </button>
            </p>
          )}
        </Field>
      </Section>

      <Section title="Categories">
        <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', margin: '0 0 8px 0' }}>
          Categories let you study a single chapter at a time on the Home screen.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {subject.categoriesOrder.length === 0 && (
            <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>
              No categories yet.
            </span>
          )}
          {subject.categoriesOrder.map((cat) => (
            <span
              key={cat}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 8px 4px 10px',
                borderRadius: 16,
                background: 'var(--color-background-info)',
                color: 'var(--color-text-info)',
                fontSize: 12,
              }}
            >
              {cat}
              <button
                onClick={() => removeCategory(cat)}
                title="Remove category"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-text-info)',
                  fontSize: 12,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCategory();
              }
            }}
            placeholder="Add category..."
            style={{ ...textInputStyle, flex: 1 }}
          />
          <button onClick={addCategory} style={btnGhost}>
            Add
          </button>
        </div>
      </Section>

      <Section title={`Terms (${subject.terms.length})`}>
        {subject.terms.map((term, idx) => (
          <TermEditor
            key={term.id}
            term={term}
            categories={subject.categoriesOrder}
            error={perTermErrors.get(idx)}
            onChange={(next) => updateTerm(idx, next)}
            onDelete={() => removeTerm(idx)}
          />
        ))}
        <button
          onClick={addTerm}
          style={{
            ...btnGhost,
            width: '100%',
            padding: '12px',
            borderStyle: 'dashed',
            marginTop: 4,
          }}
        >
          + Add term
        </button>
      </Section>

      {!isFresh && (
        <Section title="Danger zone">
          {!showDelete ? (
            <button
              onClick={() => setShowDelete(true)}
              style={{
                ...btnGhost,
                color: 'var(--color-text-danger)',
                borderColor: 'var(--color-border-danger)',
              }}
            >
              Delete subject
            </button>
          ) : (
            <div
              style={{
                padding: 12,
                border: '0.5px solid var(--color-border-danger)',
                borderRadius: 8,
                background: 'var(--color-background-danger)',
              }}
            >
              <p style={{ fontSize: 13, color: 'var(--color-text-danger)', margin: '0 0 8px 0' }}>
                This will permanently delete the subject, its in-progress session, and its history.
                Type <strong>{subject.name}</strong> to confirm.
              </p>
              <input
                type="text"
                value={deleteTyped}
                onChange={(e) => setDeleteTyped(e.target.value)}
                style={{ ...textInputStyle, marginBottom: 8 }}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => setShowDelete(false)} style={btnGhost}>
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleteTyped.trim() !== subject.name.trim()}
                  style={{
                    ...btnPrimary,
                    background: 'var(--color-text-danger)',
                    color: 'white',
                    borderColor: 'var(--color-border-danger)',
                    opacity: deleteTyped.trim() === subject.name.trim() ? 1 : 0.5,
                    cursor: deleteTyped.trim() === subject.name.trim() ? 'pointer' : 'default',
                  }}
                >
                  Permanently delete
                </button>
              </div>
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section
      style={{
        background: 'var(--color-background-primary)',
        border: '0.5px solid var(--color-border-tertiary)',
        borderRadius: 12,
        padding: '1.25rem',
        marginBottom: 14,
      }}
    >
      <h3
        style={{
          fontSize: 11,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: 'var(--color-text-tertiary)',
          margin: '0 0 12px 0',
        }}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label
        style={{
          display: 'block',
          fontSize: 12,
          fontWeight: 500,
          color: 'var(--color-text-secondary)',
          marginBottom: 4,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function ErrorPanel({ errors }) {
  return (
    <div
      style={{
        padding: '10px 14px',
        borderRadius: 8,
        background: 'var(--color-background-danger)',
        border: '0.5px solid var(--color-border-danger)',
        marginBottom: 14,
      }}
    >
      <p
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: 'var(--color-text-danger)',
          margin: '0 0 4px 0',
        }}
      >
        Couldn’t save:
      </p>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: 'var(--color-text-danger)' }}>
        {errors.map((e, i) => (
          <li key={i}>{e}</li>
        ))}
      </ul>
    </div>
  );
}

const textInputStyle = {
  width: '100%',
  padding: '8px 10px',
  fontSize: 13,
  borderRadius: 6,
  border: '0.5px solid var(--color-border-secondary)',
  background: 'var(--color-background-primary)',
  color: 'var(--color-text-primary)',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};

const btnPrimary = {
  padding: '8px 16px',
  borderRadius: 8,
  border: '0.5px solid var(--color-border-primary)',
  background: 'var(--color-background-primary)',
  color: 'var(--color-text-primary)',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
};

const btnGhost = {
  padding: '8px 16px',
  borderRadius: 8,
  border: '0.5px solid var(--color-border-secondary)',
  background: 'transparent',
  color: 'var(--color-text-secondary)',
  fontSize: 13,
  cursor: 'pointer',
};
