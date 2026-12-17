import { useEffect, useState } from 'react';

// Текущее время, которое обновляется само: «идёт сейчас», «через 15 минут»
// и смена дня в полночь не требуют перезагрузки страницы.
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, intervalMs);
    // Вкладка могла простоять в фоне: при возвращении время сразу свежее
    const onVisible = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs]);
  return now;
}
