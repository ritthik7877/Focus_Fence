import { useEffect } from 'react';

export default function useVisibility(onEvent, enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    const handleVisibility = () => onEvent(document.hidden ? 'tab_hidden' : 'tab_visible');
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [enabled, onEvent]);
}
