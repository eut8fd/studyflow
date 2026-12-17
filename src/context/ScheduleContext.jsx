import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_GROUP, HIDDEN_LESSONS, WORK_DAYS } from '../data/scheduleConfig.js';
import { createSchedule } from '../utils/schedule.js';

const ScheduleCtx = createContext(null);

function validate(raw) {
  if (!raw || !raw.meta || !Array.isArray(raw.groups) || !raw.lessons || !raw.meta.semesterStart || !raw.meta.weeks) {
    throw new Error('Файл расписания повреждён или имеет неизвестный формат');
  }
  return raw;
}

// Расписание грузится отдельным файлом: первый экран появляется сразу,
// а при сбое загрузки человек видит причину и кнопку «Повторить».
export function ScheduleProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', schedule: null, error: null });

  const load = useCallback(() => {
    setState({ status: 'loading', schedule: null, error: null });
    import('../data/schedule.json')
      .then((m) => {
        const schedule = createSchedule(validate(m.default), { workDays: WORK_DAYS, hidden: HIDDEN_LESSONS, defaultGroup: DEFAULT_GROUP });
        setState({ status: 'ready', schedule, error: null });
      })
      .catch((error) => setState({ status: 'error', schedule: null, error }));
  }, []);

  useEffect(load, [load]);

  return <ScheduleCtx.Provider value={{ ...state, reload: load }}>{children}</ScheduleCtx.Provider>;
}

export function useScheduleState() {
  return useContext(ScheduleCtx);
}

// Для экранов, которые рисуются только когда расписание готово (см. ScheduleGate)
export function useSchedule() {
  return useContext(ScheduleCtx).schedule;
}
