// Attach a global keydown handler that fires when `enabled` is true and the
// pressed key matches `key`. Ignores presses with active modifiers and
// presses originating from text inputs/textareas (so typing inside SaStage's
// textarea isn't intercepted).
import { useEffect } from 'react';

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA']);

function isTyping(target) {
  if (!target) return false;
  if (TYPING_TAGS.has(target.tagName)) return true;
  if (target.isContentEditable) return true;
  return false;
}

export function useGlobalKey(key, handler, { enabled = true, allowInInputs = false } = {}) {
  useEffect(() => {
    if (!enabled) return undefined;
    function onKey(e) {
      if (e.key !== key) return;
      if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
      if (!allowInInputs && isTyping(e.target)) return;
      e.preventDefault();
      handler(e);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [key, handler, enabled, allowInInputs]);
}
