import { useCallback, useEffect, useRef, useState } from 'react';

export function useAutoHide(delayMs = 1500) {
  const [isVisible, setIsVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clearExistingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideNow = useCallback(() => {
    clearExistingTimer();
    setIsVisible(false);
  }, [clearExistingTimer]);

  const triggerVisible = useCallback(() => {
    setIsVisible(true);
    clearExistingTimer();
    timerRef.current = window.setTimeout(() => {
      setIsVisible(false);
      timerRef.current = null;
    }, delayMs);
  }, [clearExistingTimer, delayMs]);

  useEffect(() => clearExistingTimer, [clearExistingTimer]);

  return { isVisible, triggerVisible, hideNow };
}
