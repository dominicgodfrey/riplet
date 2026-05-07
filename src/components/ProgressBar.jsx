import { getProgressPct } from '../state/selectors.js';

export default function ProgressBar({ state }) {
  const pct = getProgressPct(state);
  return (
    <div
      style={{
        width: '100%',
        height: 4,
        background: 'var(--color-background-tertiary)',
        borderRadius: 2,
        marginBottom: 16,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${pct}%`,
          background: '#4ade80',
          borderRadius: 2,
          transition: 'width 0.3s ease',
        }}
      />
    </div>
  );
}
