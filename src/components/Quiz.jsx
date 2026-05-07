import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  initSession,
  initWithUndo,
  reducerWithUndo,
} from '../state/session.js';
import {
  appendHistory,
  persistSession,
  clearSession,
} from '../state/persist.js';
import { useGlobalKey } from '../lib/useGlobalKey.js';
import StatsBar from './StatsBar.jsx';
import ProgressBar from './ProgressBar.jsx';
import TermCard from './TermCard.jsx';
import McStage from './McStage.jsx';
import SaStage from './SaStage.jsx';
import Checkpoint from './Checkpoint.jsx';
import Done from './Done.jsx';

function buildInitial(subject, chapter, resumed) {
  if (resumed) return resumed;
  const session = initSession(subject, chapter);
  if (!session) {
    // Empty subject — render Done immediately rather than crash.
    return {
      schemaVersion: 1,
      subjectId: subject.id,
      chapter,
      queue: [],
      currentIndex: 0,
      mcOptions: [],
      selectedMcId: null,
      saInput: '',
      verdict: null,
      total: 0,
      history: [],
      pendingCheckpointAnswers: [],
      view: 'done',
    };
  }
  return session;
}

export default function Quiz({ subject, chapter, resumed, onGoHome, onSessionDone }) {
  const initial = useMemo(
    () => initWithUndo(buildInitial(subject, chapter, resumed)),
    // initial is computed only once per Quiz mount; resumed/subject/chapter
    // changes happen through unmount + remount in App.jsx.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [{ state, undo }, dispatch] = useReducer(reducerWithUndo, initial);

  // ------------------------------------------------------------- persistence
  const lastFlushedLengthRef = useRef(state.history.length);
  const persistTimerRef = useRef(null);
  const sessionDoneSignaledRef = useRef(false);

  // Debounced session writes so each ADVANCE doesn't hit localStorage twice
  // (state change → useEffect → write).
  useEffect(() => {
    if (state.view === 'done') return; // session blob cleared on Done; no need to write
    if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
    persistTimerRef.current = setTimeout(() => {
      persistSession(subject.id, chapter, state);
    }, 200);
    return () => {
      if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
    };
  }, [state, subject.id, chapter]);

  // History append on every state.history extension. Tracks last-flushed via
  // ref so we don't double-write on remount or resume.
  useEffect(() => {
    if (state.history.length > lastFlushedLengthRef.current) {
      const newRecords = state.history.slice(lastFlushedLengthRef.current);
      appendHistory(subject.id, newRecords);
      lastFlushedLengthRef.current = state.history.length;
    }
  }, [state.history, subject.id]);

  // Session-done side effect: clear the saved session blob and notify App.
  useEffect(() => {
    if (state.view === 'done' && !sessionDoneSignaledRef.current) {
      sessionDoneSignaledRef.current = true;
      clearSession(subject.id, chapter);
      onSessionDone?.(subject.id, chapter);
    }
  }, [state.view, subject.id, chapter, onSessionDone]);

  // ------------------------------------------------------------- handlers
  const goHome = useCallback(() => {
    // Flush any pending debounced write before unmount.
    if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
    if (state.view !== 'done') {
      persistSession(subject.id, chapter, state);
    }
    onGoHome?.();
  }, [state, subject.id, chapter, onGoHome]);

  const handleAdvance = useCallback(() => {
    dispatch({ type: 'ADVANCE', subject });
  }, [subject]);

  const handleContinueCheckpoint = useCallback(() => {
    dispatch({ type: 'CONTINUE_FROM_CHECKPOINT' });
  }, []);

  const handleBack = useCallback(() => {
    dispatch({ type: 'BACK_ONE' });
  }, []);

  const handleSelectMc = useCallback(
    (termId) => {
      dispatch({ type: 'SELECT_MC', termId, subject });
    },
    [subject],
  );

  const handleTypeSa = useCallback((text) => {
    dispatch({ type: 'TYPE_SA', text });
  }, []);

  const handleSubmitSa = useCallback(() => {
    dispatch({ type: 'SUBMIT_SA', subject });
  }, [subject]);

  const handleSelfGrade = useCallback((correct) => {
    dispatch({ type: 'SELF_GRADE_SA', correct });
  }, []);

  const handleOverride = useCallback(() => {
    dispatch({ type: 'OVERRIDE_VERDICT' });
  }, []);

  // ------------------------------------------------------------- keyboard
  // Enter to advance / continue / go home depending on view + verdict state.
  const enterHandler = useCallback(() => {
    if (state.view === 'checkpoint') {
      handleContinueCheckpoint();
      return;
    }
    if (state.view === 'done') {
      goHome();
      return;
    }
    if (state.view !== 'quiz') return;
    if (!state.verdict) return; // no verdict yet → Enter does nothing globally
    if (state.verdict.correct === null) return; // self-grade still pending
    handleAdvance();
  }, [state.view, state.verdict, handleAdvance, handleContinueCheckpoint, goHome]);

  useGlobalKey('Enter', enterHandler, { enabled: true });

  // ------------------------------------------------------------- render
  if (state.view === 'done') {
    return <Done subject={subject} chapter={chapter} total={state.total} onGoHome={goHome} />;
  }

  const currentCard = state.queue[state.currentIndex];
  const currentTerm = currentCard
    ? subject.terms.find((t) => t.id === currentCard.termId)
    : null;

  if (state.view === 'checkpoint') {
    return (
      <div style={{ maxWidth: 720, width: '100%', padding: '1rem 0' }}>
        <StatsBar
          state={state}
          undo={undo}
          onGoHome={goHome}
          onBack={handleBack}
        />
        <Checkpoint
          subject={subject}
          records={state.pendingCheckpointAnswers}
          onContinue={handleContinueCheckpoint}
        />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 720, width: '100%', padding: '1rem 0' }}>
      <StatsBar state={state} undo={undo} onGoHome={goHome} onBack={handleBack} />
      <ProgressBar state={state} />
      {currentTerm && currentCard && (
        <>
          <TermCard term={currentTerm} stage={currentCard.stage} />
          {currentCard.stage === 'mc' ? (
            <McStage
              term={currentTerm}
              subject={subject}
              optionIds={state.mcOptions}
              selectedMcId={state.selectedMcId}
              verdict={state.verdict}
              onSelect={handleSelectMc}
              onAdvance={handleAdvance}
              onOverride={handleOverride}
            />
          ) : (
            <SaStage
              term={currentTerm}
              saInput={state.saInput}
              verdict={state.verdict}
              onType={handleTypeSa}
              onSubmit={handleSubmitSa}
              onSelfGrade={handleSelfGrade}
              onAdvance={handleAdvance}
              onOverride={handleOverride}
            />
          )}
        </>
      )}
    </div>
  );
}
