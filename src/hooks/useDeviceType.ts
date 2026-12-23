import { useEffect, useState } from 'react';
import { detectIsMobileViewport } from '../game/gameLogic';

function evaluateIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const hasTouch = 'ontouchstart' in window;
  const maxTouch = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
  return detectIsMobileViewport(window.innerWidth, hasTouch, maxTouch);
}

export function useDeviceType(): { isMobile: boolean; deviceType: 'mobile' | 'desktop' } {
  const [isMobile, setIsMobile] = useState<boolean>(evaluateIsMobile);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(evaluateIsMobile());
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return {
    isMobile,
    deviceType: isMobile ? 'mobile' : 'desktop',
  };
}
