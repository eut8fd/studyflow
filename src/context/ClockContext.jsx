import { createContext, useContext, useMemo } from 'react';
import { useNow } from '../hooks/useNow.js';
import { startOfDay, toISODate } from '../utils/date.js';

// Одно «сейчас» на всё приложение: карточки, уведомления и статистика
// не расходятся между собой на границе минуты или дня.
const ClockCtx = createContext(null);

export function ClockProvider({ children }) {
  const now = useNow(30_000);
  const todayISO = toISODate(now);
  // today меняется только при смене даты — от него зависят тяжёлые расчёты
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const today = useMemo(() => startOfDay(now), [todayISO]);
  const value = useMemo(() => ({ now, today, todayISO }), [now, today, todayISO]);
  return <ClockCtx.Provider value={value}>{children}</ClockCtx.Provider>;
}

export function useClock() {
  return useContext(ClockCtx);
}
