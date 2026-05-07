import {
  getMastered,
  getRemaining,
  getStreak,
  isBackEnabled,
} from '../state/selectors.js';

export default function StatsBar({ state, undo, onGoHome, onBack }) {
  const mastered = getMastered(state);
  const remaining = getRemaining(state);
  const streak = getStreak(state);
  const backEnabled = isBackEnabled(undo);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
        marginBottom: 12,
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: 14,
          fontSize: 12,
          color: 'var(--color-text-secondary)',
          flexWrap: 'wrap',
        }}
      >
        <span>
          Mastered:{' '}
          <strong style={{ color: 'var(--color-text-primary)' }}>
            {mastered}/{state.total}
          </strong>
        </span>
        <span>Remaining: <strong>{remaining}</strong></span>
        {streak >= 3 && (
          <span style={{ color: 'var(--color-text-warning)' }}>Streak: {streak}</span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          onClick={onBack}
          disabled={!backEnabled}
          title={backEnabled ? 'Go back one question' : 'Nothing to undo yet'}
          style={{
            padding: '6px 12px',
            borderRadius: 8,
            border: '0.5px solid var(--color-border-secondary)',
            background: 'var(--color-background-primary)',
            color: backEnabled ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)',
            fontSize: 12,
            cursor: backEnabled ? 'pointer' : 'default',
            opacity: backEnabled ? 1 : 0.5,
          }}
        >
          ← Back
        </button>
        <button
          onClick={onGoHome}
          style={{
            padding: '6px 12px',
            borderRadius: 8,
            border: '0.5px solid var(--color-border-secondary)',
            background: 'var(--color-background-primary)',
            color: 'var(--color-text-primary)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          ← Home
        </button>
      </div>
    </div>
  );
}
