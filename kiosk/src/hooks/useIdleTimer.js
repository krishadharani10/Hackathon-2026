import { useEffect, useRef } from 'react';

export const useIdleTimer = (onIdle, idleTimeMs = 60000) => {
  const timerRef = useRef(null);

  useEffect(() => {
    const handleActivity = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        onIdle();
      }, idleTimeMs);
    };

    // Attach listeners
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('touchstart', handleActivity);
    window.addEventListener('click', handleActivity);

    // Initial trigger
    handleActivity();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('click', handleActivity);
    };
  }, [onIdle, idleTimeMs]);

  return null;
};
