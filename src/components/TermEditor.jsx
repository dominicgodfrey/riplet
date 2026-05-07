export default function TermEditor({ term, categories, error, onChange, onDelete }) {
  return (
    <div
      style={{
        background: 'var(--color-background-primary)',
        border: `0.5px solid ${error ? 'var(--color-border-danger)' : 'var(--color-border-tertiary)'}`,
        borderRadius: 10,
        padding: 12,
        marginBottom: 8,
      }}
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input
          type="text"
          value={term.term}
          onChange={(e) => onChange({ ...term, term: e.target.value })}
          placeholder="Term"
          style={inputStyle({ flex: 2 })}
        />
        <CategorySelect
          value={term.category}
          categories={categories}
          onChange={(value) => onChange({ ...term, category: value })}
        />
        <button
          onClick={onDelete}
          title="Delete term"
          style={{
            padding: '6px 10px',
            borderRadius: 6,
            border: '0.5px solid var(--color-border-danger)',
            background: 'transparent',
            color: 'var(--color-text-danger)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>
      <textarea
        value={term.definitions[0] ?? ''}
        onChange={(e) => onChange({ ...term, definitions: [e.target.value] })}
        placeholder="Definition"
        rows={2}
        style={{
          ...inputStyle({ width: '100%' }),
          minHeight: 60,
          resize: 'vertical',
          lineHeight: 1.5,
        }}
      />
      {error && (
        <p style={{ fontSize: 11, color: 'var(--color-text-danger)', margin: '6px 0 0 0' }}>
          {error}
        </p>
      )}
    </div>
  );
}

function CategorySelect({ value, categories, onChange }) {
  return (
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      style={{
        ...inputStyle({ flex: 1, minWidth: 100 }),
      }}
    >
      <option value="">(no category)</option>
      {categories.map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </select>
  );
}

function inputStyle(extra = {}) {
  return {
    padding: '8px 10px',
    fontSize: 13,
    borderRadius: 6,
    border: '0.5px solid var(--color-border-secondary)',
    background: 'var(--color-background-primary)',
    color: 'var(--color-text-primary)',
    fontFamily: 'inherit',
    ...extra,
  };
}
