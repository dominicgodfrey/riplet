import { useEffect, useMemo, useState } from 'react';
import { listSessionsWithSummaries, loadSession, clearSession } from '../state/persist.js';
import { deleteUserSubject } from '../data/userSubjects.js';
import { downloadSubjectJson } from '../lib/exportImport.js';
import ImportDialog from './ImportDialog.jsx';

const CARD_BG = 'var(--color-background-primary)';
const CARD_BORDER = '0.5px solid var(--color-border-tertiary)';

function SourceBadge({ source }) {
  const styles = {
    bundled: { bg: 'var(--color-background-info)', color: 'var(--color-text-info)', label: 'Bundled' },
    user: { bg: 'var(--color-background-success)', color: 'var(--color-text-success)', label: 'Yours' },
    imported: { bg: 'var(--color-background-warning)', color: 'var(--color-text-warning)', label: 'Imported' },
  };
  const s = styles[source] ?? styles.user;
  return (
    <span
      style={{
        fontSize: 10,
        fontWeight: 500,
        padding: '2px 8px',
        borderRadius: 20,
        background: s.bg,
        color: s.color,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
      }}
    >
      {s.label}
    </span>
  );
}

function ResumeBanner({ session, subject, onResume, onDiscard }) {
  if (!subject) return null;
  return (
    <div
      style={{
        background: 'var(--color-background-warning)',
        border: '0.5px solid var(--color-border-tertiary)',
        borderRadius: 10,
        padding: '12px 16px',
        marginBottom: 10,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ fontSize: 13, color: 'var(--color-text-warning)' }}>
        <strong>Resume {subject.name}</strong>
        <span style={{ color: 'var(--color-text-secondary)', marginLeft: 8 }}>
          {session.chapter} — {session.mastered}/{session.total} mastered
        </span>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button onClick={() => onResume(session)} style={btnPrimary()}>
          Resume
        </button>
        <button onClick={() => onDiscard(session)} style={btnGhost()}>
          Discard
        </button>
      </div>
    </div>
  );
}

function btnPrimary() {
  return {
    padding: '6px 14px',
    borderRadius: 8,
    border: '0.5px solid var(--color-border-primary)',
    background: 'var(--color-background-primary)',
    color: 'var(--color-text-primary)',
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
  };
}

function btnGhost() {
  return {
    padding: '6px 14px',
    borderRadius: 8,
    border: '0.5px solid var(--color-border-secondary)',
    background: 'transparent',
    color: 'var(--color-text-tertiary)',
    fontSize: 12,
    cursor: 'pointer',
  };
}

function btnDanger() {
  return {
    padding: '6px 14px',
    borderRadius: 8,
    border: '0.5px solid var(--color-border-danger)',
    background: 'transparent',
    color: 'var(--color-text-danger)',
    fontSize: 12,
    cursor: 'pointer',
  };
}

function ChapterChips({ subject, onPick }) {
  const counts = useMemo(() => {
    const m = new Map();
    for (const t of subject.terms) {
      m.set(t.category || 'Uncategorized', (m.get(t.category || 'Uncategorized') ?? 0) + 1);
    }
    const ordered = [];
    for (const cat of subject.categoriesOrder) {
      if (m.has(cat)) ordered.push([cat, m.get(cat)]);
    }
    for (const [cat, n] of m) {
      if (!subject.categoriesOrder.includes(cat)) ordered.push([cat, n]);
    }
    return ordered;
  }, [subject]);
  return (
    <div style={{ marginTop: 12 }}>
      <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 8, marginTop: 0 }}>
        Choose a chapter
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button onClick={() => onPick('All')} style={chipStyle(true)}>
          All ({subject.terms.length})
        </button>
        {counts.map(([cat, n]) => (
          <button key={cat} onClick={() => onPick(cat)} style={chipStyle(false)}>
            {cat} ({n})
          </button>
        ))}
      </div>
    </div>
  );
}

function chipStyle(emphasized) {
  return {
    padding: '6px 12px',
    borderRadius: 8,
    border: `0.5px solid ${emphasized ? 'var(--color-border-primary)' : 'var(--color-border-secondary)'}`,
    background: emphasized ? 'var(--color-background-info)' : 'var(--color-background-primary)',
    color: 'var(--color-text-primary)',
    fontSize: 12,
    fontWeight: emphasized ? 500 : 400,
    cursor: 'pointer',
  };
}

function SubjectCard({ subject, expanded, onToggle, onPickChapter, onEdit, onDuplicate, onExport, onDelete }) {
  const isBundled = subject.source === 'bundled';
  return (
    <div
      style={{
        background: CARD_BG,
        border: CARD_BORDER,
        borderRadius: 12,
        padding: '14px 16px',
        marginBottom: 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <button
          onClick={onToggle}
          style={{
            flex: 1,
            textAlign: 'left',
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            color: 'var(--color-text-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 16, fontWeight: 500 }}>{subject.name || '(unnamed)'}</span>
            <SourceBadge source={subject.source} />
            {isBundled && (
              <span title="Read-only — Duplicate to edit" style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
                ▣
              </span>
            )}
          </div>
          {subject.description && (
            <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', margin: '0 0 4px 0', lineHeight: 1.5 }}>
              {subject.description}
            </p>
          )}
          <p style={{ fontSize: 11, color: 'var(--color-text-tertiary)', margin: 0 }}>
            {subject.terms.length} term{subject.terms.length === 1 ? '' : 's'} · {subject.categoriesOrder.length} categor{subject.categoriesOrder.length === 1 ? 'y' : 'ies'}
          </p>
        </button>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
          {isBundled ? (
            <button onClick={onDuplicate} style={btnGhost()}>
              Duplicate
            </button>
          ) : (
            <>
              <button onClick={onEdit} style={btnGhost()}>
                Edit
              </button>
              <button onClick={onDelete} style={btnDanger()}>
                Delete
              </button>
            </>
          )}
          <button onClick={onExport} style={btnGhost()}>
            Export
          </button>
        </div>
      </div>
      {expanded && <ChapterChips subject={subject} onPick={onPickChapter} />}
    </div>
  );
}

export default function Home({ subjects, onStart, onCreate, onEdit, onDuplicate, onAfterImport, onAfterDelete }) {
  const [expandedId, setExpandedId] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [sessions, setSessions] = useState(() => listSessionsWithSummaries());

  useEffect(() => {
    setSessions(listSessionsWithSummaries());
  }, [subjects]);

  function handlePickChapter(subject, chapter) {
    // If a session is already in progress for this (subject, chapter), resume
    // it instead of clobbering it. Use the explicit Resume banner above to be
    // sure, but a chapter click should never silently destroy progress.
    const existing = loadSession(subject.id, chapter);
    onStart(subject, chapter, existing);
  }

  function handleResume(session) {
    const subj = subjects.find((s) => s.id === session.subjectId);
    if (!subj) {
      // Subject was deleted — discard the orphaned session.
      clearSession(session.subjectId, session.chapter);
      setSessions(listSessionsWithSummaries());
      return;
    }
    const state = loadSession(session.subjectId, session.chapter);
    onStart(subj, session.chapter, state);
  }

  function handleDiscardSession(session) {
    clearSession(session.subjectId, session.chapter);
    setSessions(listSessionsWithSummaries());
  }

  function handleDelete(subject) {
    const confirm = window.confirm(
      `Delete "${subject.name}"? This will also clear its progress and history.`,
    );
    if (!confirm) return;
    deleteUserSubject(subject.id);
    onAfterDelete?.();
  }

  return (
    <div style={{ maxWidth: 720, width: '100%', padding: '1rem 0' }}>
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 500, margin: '0 0 4px 0', color: 'var(--color-text-primary)' }}>
          Riplet
        </h1>
        <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.5 }}>
          A local flashcard study app. Pick a subject below or build your own.
        </p>
      </header>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <button onClick={onCreate} style={{ ...btnPrimary(), padding: '8px 16px', fontSize: 13 }}>
          + New Subject
        </button>
        <button onClick={() => setShowImport(true)} style={{ ...btnGhost(), padding: '8px 16px', fontSize: 13 }}>
          Import JSON
        </button>
      </div>

      {sessions.length > 0 && (
        <section style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-tertiary)', marginBottom: 8 }}>
            In progress
          </p>
          {sessions.map((s) => {
            const subj = subjects.find((x) => x.id === s.subjectId);
            return (
              <ResumeBanner
                key={`${s.subjectId}::${s.chapter}`}
                session={s}
                subject={subj}
                onResume={handleResume}
                onDiscard={handleDiscardSession}
              />
            );
          })}
        </section>
      )}

      <section>
        <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-tertiary)', marginBottom: 8 }}>
          Subjects
        </p>
        {subjects.length === 0 && (
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            No subjects yet. Create one with <strong>+ New Subject</strong> or import a JSON file.
          </p>
        )}
        {subjects.map((subject) => (
          <SubjectCard
            key={subject.id}
            subject={subject}
            expanded={expandedId === subject.id}
            onToggle={() => setExpandedId((cur) => (cur === subject.id ? null : subject.id))}
            onPickChapter={(chapter) => handlePickChapter(subject, chapter)}
            onEdit={() => onEdit(subject)}
            onDuplicate={() => onDuplicate(subject)}
            onExport={() => downloadSubjectJson(subject)}
            onDelete={() => handleDelete(subject)}
          />
        ))}
      </section>

      {showImport && (
        <ImportDialog
          existingIds={new Set(subjects.map((s) => s.id))}
          bundledIds={new Set(subjects.filter((s) => s.source === 'bundled').map((s) => s.id))}
          onClose={() => setShowImport(false)}
          onImported={() => {
            setShowImport(false);
            onAfterImport?.();
          }}
        />
      )}
    </div>
  );
}
