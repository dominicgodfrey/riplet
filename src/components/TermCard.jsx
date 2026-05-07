export default function TermCard({ term, stage }) {
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 500,
            padding: '3px 10px',
            borderRadius: 20,
            background: stage === 'mc' ? 'var(--color-background-info)' : 'var(--color-background-warning)',
            color: stage === 'mc' ? 'var(--color-text-info)' : 'var(--color-text-warning)',
          }}
        >
          {stage === 'mc' ? 'Stage 1: Multiple choice' : 'Stage 2: Written answer'}
        </span>
      </div>
      <div
        style={{
          background: 'var(--color-background-primary)',
          border: '0.5px solid var(--color-border-tertiary)',
          borderRadius: 12,
          padding: '1.25rem 1.5rem',
          marginBottom: 14,
          position: 'relative',
        }}
      >
        {term.category && (
          <span
            style={{
              position: 'absolute',
              top: 12,
              right: 14,
              fontSize: 11,
              color: 'var(--color-text-tertiary)',
            }}
          >
            {term.category}
          </span>
        )}
        <p
          style={{
            fontSize: 11,
            fontWeight: 500,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: 'var(--color-text-tertiary)',
            margin: '0 0 8px 0',
          }}
        >
          Define this term
        </p>
        <p
          style={{
            fontSize: 19,
            fontWeight: 500,
            color: 'var(--color-text-primary)',
            lineHeight: 1.35,
            margin: 0,
          }}
        >
          {term.term}
        </p>
        {term.images?.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {term.images.map((img, i) => (
              <img
                key={i}
                src={img.src}
                alt={img.alt || ''}
                style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 6 }}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
