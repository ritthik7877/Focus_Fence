import { useEffect, useRef } from 'react';

export default function useIdle(onEvent, enabled, thresholdSeconds) {
  const idleRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      idleRef.current = false;
      return undefined;
    }
    let timeout;
    const markActive = () => {
      window.clearTimeout(timeout);
      if (idleRef.current) {
        idleRef.current = false;
        onEvent('idle_end');
      }
      timeout = window.setTimeout(() => {
        if (!document.hidden && !idleRef.current) {
          idleRef.current = true;
          onEvent('idle_start');
        }
      }, thresholdSeconds * 1000);
    };
    const handleVisibility = () => {
      if (document.hidden) {
        window.clearTimeout(timeout);
        if (idleRef.current) {
          idleRef.current = false;
          onEvent('idle_end');
        }
      } else {
        markActive();
      }
    };
    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((type) => window.addEventListener(type, markActive, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibility);
    markActive();
    return () => {
      window.clearTimeout(timeout);
      activityEvents.forEach((type) => window.removeEventListener(type, markActive));
      document.removeEventListener('visibilitychange', handleVisibility);
      idleRef.current = false;
    };
  }, [enabled, thresholdSeconds, onEvent]);
}
