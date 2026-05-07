export default function Checkpoint({ subject, records, onContinue }) {
  const got = records.filter((r) => r.correct);
  const missed = records.filter((r) => !r.correct);

  function lookupTerm(termId) {
    return subject.terms.find((t) => t.id === termId);
  }

  return (
    <div
      style={{
        background: 'var(--color-background-primary)',
        border: '0.5px solid var(--color-border-tertiary)',
        borderRadius: 12,
        padding: '1.25rem',
        marginBottom: 16,
      }}
    >
      <h2
        style={{
          fontSize: 18,
          fontWeight: 500,
          color: 'var(--color-text-primary)',
          margin: '0 0 4px 0',
        }}
      >
        Checkpoint — every 10 answers
      </h2>
      <p
        style={{
          fontSize: 13,
          color: 'var(--color-text-secondary)',
          margin: '0 0 16px 0',
        }}
      >
        A quick review of the last 10 answers before you continue.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
        }}
      >
        <Column
          title={`Got these (${got.length}/10)`}
          accentColor="var(--color-text-success)"
          accentBg="var(--color-background-success)"
          records={got}
          lookupTerm={lookupTerm}
          emptyText="None this round."
        />
        <Column
          title={`Missed these (${missed.length}/10)`}
          accentColor="var(--color-text-danger)"
          accentBg="var(--color-background-danger)"
          records={missed}
          lookupTerm={lookupTerm}
          emptyText="Nothing missed — nice run."
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
        <button
          onClick={onContinue}
          style={{
            padding: '8px 22px',
            borderRadius: 8,
            border: '0.5px solid var(--color-border-primary)',
            background: 'var(--color-background-primary)',
            color: 'var(--color-text-primary)',
            fontSize: 14,
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          Continue →
        </button>
      </div>
    </div>
  );
}

function Column({ title, accentColor, accentBg, records, lookupTerm, emptyText }) {
  return (
    <div>
      <p
        style={{
          fontSize: 11,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: accentColor,
          background: accentBg,
          padding: '4px 10px',
          borderRadius: 6,
          display: 'inline-block',
          margin: '0 0 10px 0',
        }}
      >
        {title}
      </p>
      {records.length === 0 ? (
        <p style={{ fontSize: 12, color: 'var(--color-text-tertiary)', margin: 0 }}>
          {emptyText}
        </p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {records.map((r, i) => {
            const term = lookupTerm(r.termId);
            if (!term) return null;
            return (
              <li
                key={`${r.termId}-${i}`}
                style={{
                  background: 'var(--color-background-secondary)',
                  borderRadius: 8,
                  padding: '8px 10px',
                }}
              >
                <p
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: 'var(--color-text-primary)',
                    margin: '0 0 2px 0',
                  }}
                >
                  {term.term}
                  <span
                    style={{
                      fontSize: 10,
                      color: 'var(--color-text-tertiary)',
                      marginLeft: 6,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {r.stage}
                  </span>
                </p>
                <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  {term.definitions[0]}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
