import { useState } from 'react';
import { readJsonFile } from '../lib/exportImport.js';
import { validateSubject } from '../data/validateSubject.js';
import { saveUserSubject, generateSubjectId } from '../data/userSubjects.js';

export default function ImportDialog({ existingIds, bundledIds, onClose, onImported }) {
  const [stage, setStage] = useState('pick'); // pick | error | conflict | success
  const [subject, setSubject] = useState(null);
  const [errors, setErrors] = useState([]);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await readJsonFile(file);
      const result = validateSubject({ ...raw, source: 'imported' });
      if (!result.ok) {
        setErrors(result.errors);
        setStage('error');
        return;
      }
      const incoming = result.normalized;
      if (existingIds.has(incoming.id)) {
        setSubject(incoming);
        setStage('conflict');
        return;
      }
      saveUserSubject(incoming);
      setSubject(incoming);
      setStage('success');
    } catch (err) {
      setErrors([err.message || String(err)]);
      setStage('error');
    }
  }

  function handleReplace() {
    if (!subject) return;
    if (bundledIds.has(subject.id)) return; // safety — UI doesn't show Replace for bundled
    saveUserSubject(subject);
    setStage('success');
  }

  function handleRename() {
    if (!subject) return;
    const newId = generateSubjectId(subject.name || subject.id, existingIds);
    const renamed = { ...subject, id: newId };
    saveUserSubject(renamed);
    setSubject(renamed);
    setStage('success');
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 100,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: 'var(--color-background-primary)',
          border: '0.5px solid var(--color-border-tertiary)',
          borderRadius: 12,
          padding: '1.5rem',
          maxWidth: 480,
          width: '100%',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 12,
          }}
        >
          <h2 style={{ fontSize: 18, fontWeight: 500, margin: 0, color: 'var(--color-text-primary)' }}>
            Import subject
          </h2>
          <button onClick={onClose} style={closeBtn}>
            ✕
          </button>
        </header>

        {stage === 'pick' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 0 }}>
              Pick a <code>.json</code> file exported from Riplet (or matching the same schema).
            </p>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFile}
              style={{ marginTop: 8 }}
            />
          </>
        )}

        {stage === 'error' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--color-text-danger)', marginTop: 0 }}>
              Couldn’t import — the file failed validation:
            </p>
            <ul style={{ fontSize: 12, color: 'var(--color-text-danger)', paddingLeft: 18 }}>
              {errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 12 }}>
              <button
                onClick={() => {
                  setErrors([]);
                  setStage('pick');
                }}
                style={primaryBtn}
              >
                Try another file
              </button>
            </div>
          </>
        )}

        {stage === 'conflict' && subject && (
          <>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 0 }}>
              A subject with id <code>{subject.id}</code> already exists.
            </p>
            <p style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>
              {bundledIds.has(subject.id)
                ? 'This id belongs to a bundled subject. You can only import as a renamed copy.'
                : 'You can replace the existing one or import as a renamed copy.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
              <button onClick={onClose} style={ghostBtn}>
                Cancel
              </button>
              <button onClick={handleRename} style={primaryBtn}>
                Rename and import
              </button>
              {!bundledIds.has(subject.id) && (
                <button onClick={handleReplace} style={dangerBtn}>
                  Replace existing
                </button>
              )}
            </div>
          </>
        )}

        {stage === 'success' && subject && (
          <>
            <p style={{ fontSize: 13, color: 'var(--color-text-success)', marginTop: 0 }}>
              ✓ Imported <strong>{subject.name}</strong> ({subject.terms.length} terms) as{' '}
              <code>{subject.id}</code>.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 12 }}>
              <button onClick={onImported} style={primaryBtn}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const primaryBtn = {
  padding: '6px 14px',
  borderRadius: 8,
  border: '0.5px solid var(--color-border-primary)',
  background: 'var(--color-background-primary)',
  color: 'var(--color-text-primary)',
  fontSize: 12,
  fontWeight: 500,
  cursor: 'pointer',
};

const ghostBtn = {
  padding: '6px 14px',
  borderRadius: 8,
  border: '0.5px solid var(--color-border-secondary)',
  background: 'transparent',
  color: 'var(--color-text-secondary)',
  fontSize: 12,
  cursor: 'pointer',
};

const dangerBtn = {
  padding: '6px 14px',
  borderRadius: 8,
  border: '0.5px solid var(--color-border-danger)',
  background: 'transparent',
  color: 'var(--color-text-danger)',
  fontSize: 12,
  cursor: 'pointer',
};

const closeBtn = {
  background: 'none',
  border: 'none',
  color: 'var(--color-text-tertiary)',
  fontSize: 16,
  cursor: 'pointer',
  padding: 0,
};
