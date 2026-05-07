export default function Done({ subject, chapter, total, onGoHome }) {
  return (
    <div
      style={{
        maxWidth: 600,
        width: '100%',
        padding: '3rem 0',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 48, marginBottom: 12 }}>✓</div>
      <h2
        style={{
          fontSize: 22,
          fontWeight: 500,
          color: 'var(--color-text-primary)',
          margin: '0 0 8px 0',
        }}
      >
        Session complete
      </h2>
      <p
        style={{
          fontSize: 15,
          color: 'var(--color-text-secondary)',
          margin: '0 0 24px 0',
        }}
      >
        You mastered all {total} term{total === 1 ? '' : 's'} in{' '}
        {chapter === 'All' ? 'every chapter' : chapter} of {subject.name}.
      </p>
      <button
        onClick={onGoHome}
        style={{
          padding: '10px 24px',
          borderRadius: 10,
          border: '0.5px solid var(--color-border-primary)',
          background: 'var(--color-background-primary)',
          color: 'var(--color-text-primary)',
          fontSize: 14,
          cursor: 'pointer',
          fontWeight: 500,
        }}
      >
        Back to home
      </button>
    </div>
  );
}
