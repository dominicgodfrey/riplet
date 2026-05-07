import { useCallback, useEffect, useState } from 'react';
import { loadAllSubjects } from './data/loadSubjects.js';
import {
  saveUserSubject,
  duplicateAsUserSubject,
  emptySubject,
} from './data/userSubjects.js';
import { clearSession } from './state/persist.js';
import Home from './components/Home.jsx';
import Quiz from './components/Quiz.jsx';
import SubjectEditor from './components/SubjectEditor.jsx';

export default function App() {
  const [subjects, setSubjects] = useState(() => loadAllSubjects());
  const [view, setView] = useState('home');
  // Quiz context
  const [activeSubjectId, setActiveSubjectId] = useState(null);
  const [activeChapter, setActiveChapter] = useState('All');
  const [resumedState, setResumedState] = useState(null);
  // Editor context — null subject means "new"
  const [editingSubject, setEditingSubject] = useState(null);

  const refreshSubjects = useCallback(() => {
    setSubjects(loadAllSubjects());
  }, []);

  const startSession = useCallback((subject, chapter, resumed = null) => {
    setActiveSubjectId(subject.id);
    setActiveChapter(chapter);
    setResumedState(resumed);
    setView('quiz');
  }, []);

  const goHome = useCallback(() => {
    setView('home');
    setResumedState(null);
    refreshSubjects();
  }, [refreshSubjects]);

  const openEditorForNew = useCallback(() => {
    const taken = new Set(subjects.map((s) => s.id));
    setEditingSubject(emptySubject(taken));
    setView('editor');
  }, [subjects]);

  const openEditorForUser = useCallback((subject) => {
    setEditingSubject(subject);
    setView('editor');
  }, []);

  const openEditorForBundledDuplicate = useCallback(
    (bundled) => {
      const taken = new Set(subjects.map((s) => s.id));
      const dup = duplicateAsUserSubject(bundled, taken);
      // Persist the duplicate immediately so it shows up if the user cancels.
      // Actually no — only persist on Save. Editor handles a "fresh" subject.
      setEditingSubject(dup);
      setView('editor');
    },
    [subjects],
  );

  const onEditorSave = useCallback(
    (subject) => {
      saveUserSubject(subject);
      refreshSubjects();
      setEditingSubject(null);
      setView('home');
    },
    [refreshSubjects],
  );

  const onEditorCancel = useCallback(() => {
    setEditingSubject(null);
    setView('home');
  }, []);

  // After deletion via editor, the editor itself triggers a refresh + return.
  const onEditorDelete = useCallback(() => {
    refreshSubjects();
    setEditingSubject(null);
    setView('home');
  }, [refreshSubjects]);

  const activeSubject =
    activeSubjectId != null ? subjects.find((s) => s.id === activeSubjectId) : null;

  // Page-title for quick orientation in browser tab.
  useEffect(() => {
    if (view === 'quiz' && activeSubject) {
      document.title = `${activeSubject.name} — Riplet`;
    } else if (view === 'editor') {
      document.title = 'Edit subject — Riplet';
    } else {
      document.title = 'Riplet';
    }
  }, [view, activeSubject]);

  if (view === 'editor' && editingSubject) {
    return (
      <SubjectEditor
        initialSubject={editingSubject}
        existingIds={new Set(subjects.map((s) => s.id))}
        onSave={onEditorSave}
        onCancel={onEditorCancel}
        onDelete={onEditorDelete}
      />
    );
  }

  if (view === 'quiz' && activeSubject) {
    return (
      <Quiz
        subject={activeSubject}
        chapter={activeChapter}
        resumed={resumedState}
        onGoHome={goHome}
        onSessionDone={(subjectId, chapter) => {
          // Clear the saved session so the next entry starts fresh.
          clearSession(subjectId, chapter);
        }}
      />
    );
  }

  return (
    <Home
      subjects={subjects}
      onStart={startSession}
      onCreate={openEditorForNew}
      onEdit={openEditorForUser}
      onDuplicate={openEditorForBundledDuplicate}
      onAfterImport={refreshSubjects}
      onAfterDelete={refreshSubjects}
    />
  );
}
