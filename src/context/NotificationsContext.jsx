import { createContext, useCallback, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { KEYS } from '../utils/storage.js';
import { buildNotifications } from '../utils/notifications.js';
import { useClock } from './ClockContext.jsx';
import { useScheduleState } from './ScheduleContext.jsx';
import { useSettings } from './SettingsContext.jsx';
import { useTasks } from './TasksContext.jsx';

const NotificationsCtx = createContext(null);
const EMPTY = { read: [] };
const normalize = (v) => ({ read: Array.isArray(v?.read) ? v.read.filter((x) => typeof x === 'string').slice(-500) : [] });

export function NotificationsProvider({ children }) {
  const { now } = useClock();
  const { tasks } = useTasks();
  const { settings } = useSettings();
  const { schedule } = useScheduleState();
  const [state, setState, reset] = useLocalStorage(KEYS.notifications, EMPTY, { normalize });

  const group = schedule ? schedule.resolveGroup(settings.group) : null;
  const items = useMemo(() => buildNotifications({ tasks, schedule, group, now }), [tasks, schedule, group, now]);
  const readSet = useMemo(() => new Set(state.read), [state.read]);
  const unread = items.filter((n) => !readSet.has(n.id)).length;

  const markRead = useCallback((ids) => setState((s) => normalize({ read: [...new Set([...s.read, ...ids])] })), [setState]);

  const value = useMemo(
    () => ({ items, readSet, unread, markRead, markAllRead: () => markRead(items.map((n) => n.id)), state, replace: setState, reset }),
    [items, readSet, unread, markRead, state, setState, reset],
  );
  return <NotificationsCtx.Provider value={value}>{children}</NotificationsCtx.Provider>;
}

export function useNotifications() {
  return useContext(NotificationsCtx);
}
