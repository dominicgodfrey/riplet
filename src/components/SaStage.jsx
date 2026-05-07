import { useEffect, useRef } from 'react';

export default function SaStage({
  term,
  saInput,
  verdict,
  onType,
  onSubmit,
  onSelfGrade,
  onAdvance,
  onOverride,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    // Autofocus when stage mounts (and verdict cleared on new card mount).
    if (!verdict) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [verdict]);

  const showResult = verdict !== null;
  const verdictGraded = verdict !== null && verdict.correct !== null;
  const correct = verdict?.correct;
  const overridden = verdict?.overridden;
  const mode = verdict?.mode;

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !showResult) {
      e.preventDefault();
      if (saInput.trim()) onSubmit();
    }
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <textarea
        ref={inputRef}
        value={saInput}
        onChange={(e) => onType(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={showResult}
        placeholder="Type the definition from memory..."
        style={{
          width: '100%',
          minHeight: 90,
          padding: 14,
          fontSize: 14,
          borderRadius: 10,
          border: '0.5px solid var(--color-border-secondary)',
          background: 'var(--color-background-primary)',
          color: 'var(--color-text-primary)',
          resize: 'vertical',
          lineHeight: 1.6,
        }}
      />

      {!showResult && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
          <button
            onClick={() => {
              // Submit (reveals definition + sets verdict.correct = null when
              // input doesn't match), then self-grade incorrect. Both dispatches
              // are batched into the same render and applied sequentially by
              // the reducer.
              onSubmit();
              onSelfGrade(false);
            }}
            style={{
              padding: '8px 18px',
              borderRadius: 8,
              border: '0.5px solid var(--color-border-secondary)',
              background: 'var(--color-background-primary)',
              color: 'var(--color-text-tertiary)',
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            I don’t know
          </button>
          <button
            onClick={onSubmit}
            disabled={!saInput.trim()}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: '0.5px solid var(--color-border-primary)',
              background: 'var(--color-background-primary)',
              color: 'var(--color-text-primary)',
              fontSize: 14,
              cursor: saInput.trim() ? 'pointer' : 'default',
              fontWeight: 500,
              opacity: saInput.trim() ? 1 : 0.5,
            }}
          >
            Submit
          </button>
        </div>
      )}

      {showResult && (
        <div style={{ marginTop: 12 }}>
          {verdictGraded && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 10,
                marginBottom: 10,
                background: correct ? 'var(--color-background-success)' : 'var(--color-background-danger)',
                border: `0.5px solid ${correct ? 'var(--color-border-success)' : 'var(--color-border-danger)'}`,
              }}
            >
              <p
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  margin: '0 0 4px 0',
                  color: correct ? 'var(--color-text-success)' : 'var(--color-text-danger)',
                }}
              >
                {correct ? 'Mastered!' : 'Not quite — reset to multiple choice.'}
              </p>
              <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.5 }}>
                {mode === 'auto-exact' && correct
                  ? 'Exact match — you nailed the wording.'
                  : mode === 'self-graded' && correct
                    ? 'Marked correct.'
                    : mode === 'self-graded' && !correct
                      ? 'Marked incorrect.'
                      : 'No worries — review and try again next round.'}
              </p>
            </div>
          )}

          <div
            style={{
              padding: '12px 16px',
              borderRadius: 10,
              background: 'var(--color-background-secondary)',
              marginBottom: 10,
            }}
          >
            <p
              style={{
                fontSize: 11,
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--color-text-tertiary)',
                margin: '0 0 6px 0',
              }}
            >
              Full definition
            </p>
            <p style={{ fontSize: 13, color: 'var(--color-text-primary)', margin: 0, lineHeight: 1.6 }}>
              {term.definitions[0]}
            </p>
            {term.definitions.length > 1 && (
              <ul style={{ marginTop: 8, paddingLeft: 18, color: 'var(--color-text-secondary)', fontSize: 12 }}>
                {term.definitions.slice(1).map((d, i) => (
                  <li key={i} style={{ lineHeight: 1.5 }}>{d}</li>
                ))}
              </ul>
            )}
          </div>

          {!verdictGraded && (
            // Self-grade prompt: definition is shown above; user picks Correct or Incorrect.
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <p
                style={{
                  flex: 1,
                  fontSize: 12,
                  color: 'var(--color-text-secondary)',
                  margin: 0,
                  alignSelf: 'center',
                }}
              >
                Did your answer capture the core idea?
              </p>
              <button
                onClick={() => onSelfGrade(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: 8,
                  border: '0.5px solid var(--color-border-danger)',
                  background: 'var(--color-background-primary)',
                  color: 'var(--color-text-danger)',
                  fontSize: 13,
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                Incorrect
              </button>
              <button
                onClick={() => onSelfGrade(true)}
                style={{
                  padding: '8px 18px',
                  borderRadius: 8,
                  border: '0.5px solid var(--color-border-success)',
                  background: 'var(--color-background-primary)',
                  color: 'var(--color-text-success)',
                  fontSize: 13,
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                Correct
              </button>
            </div>
          )}

          {verdictGraded && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <button
                onClick={onOverride}
                disabled={overridden}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: '0.5px solid var(--color-border-secondary)',
                  background: 'var(--color-background-primary)',
                  color: 'var(--color-text-tertiary)',
                  fontSize: 12,
                  cursor: overridden ? 'default' : 'pointer',
                  opacity: overridden ? 0.6 : 1,
                }}
              >
                {overridden
                  ? 'Verdict flipped'
                  : correct
                    ? 'Override — mark incorrect'
                    : 'Override — I was correct'}
              </button>
              <button
                onClick={onAdvance}
                style={{
                  padding: '8px 20px',
                  borderRadius: 8,
                  border: '0.5px solid var(--color-border-primary)',
                  background: 'var(--color-background-primary)',
                  color: 'var(--color-text-primary)',
                  fontSize: 14,
                  cursor: 'pointer',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                }}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
