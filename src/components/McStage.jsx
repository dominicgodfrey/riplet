export default function McStage({
  term,
  subject,
  optionIds,
  selectedMcId,
  verdict,
  onSelect,
  onAdvance,
  onOverride,
}) {
  const options = optionIds
    .map((id) => subject.terms.find((t) => t.id === id))
    .filter(Boolean);
  const showResult = verdict !== null;
  const correct = verdict?.correct;
  const overridden = verdict?.overridden;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
      {options.map((opt, i) => {
        const isSelected = selectedMcId === opt.id;
        const isCorrectAnswer = opt.id === term.id;
        let bg = 'var(--color-background-primary)';
        let borderColor = 'var(--color-border-secondary)';
        let textColor = 'var(--color-text-primary)';
        if (showResult && isCorrectAnswer) {
          bg = 'var(--color-background-success)';
          borderColor = 'var(--color-border-success)';
          textColor = 'var(--color-text-success)';
        } else if (showResult && isSelected && !isCorrectAnswer) {
          bg = 'var(--color-background-danger)';
          borderColor = 'var(--color-border-danger)';
          textColor = 'var(--color-text-danger)';
        }
        return (
          <button
            key={opt.id}
            onClick={() => onSelect(opt.id)}
            disabled={showResult}
            style={{
              padding: '12px 16px',
              borderRadius: 10,
              border: `0.5px solid ${borderColor}`,
              background: bg,
              color: textColor,
              fontSize: 13,
              cursor: showResult ? 'default' : 'pointer',
              textAlign: 'left',
              lineHeight: 1.55,
              transition: 'all 0.15s',
              opacity: showResult && !isSelected && !isCorrectAnswer ? 0.5 : 1,
            }}
          >
            <span style={{ fontWeight: 500, marginRight: 8, color: 'var(--color-text-tertiary)' }}>
              {String.fromCharCode(65 + i)}.
            </span>
            {opt.definitions[0] ?? ''}
          </button>
        );
      })}
      {showResult && (
        <div style={{ marginTop: 6 }}>
          <p
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: correct ? 'var(--color-text-success)' : 'var(--color-text-danger)',
              margin: '0 0 8px 0',
            }}
          >
            {correct
              ? 'Correct — you’ll see this again as a written question.'
              : 'Incorrect — this one stays in the MC pool.'}
          </p>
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
        </div>
      )}
    </div>
  );
}
