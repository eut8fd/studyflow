import { addDays, diffDays, isValidISODate, isoWeekday, parseISODate, toISODate } from './date.js';

export const PRIORITIES = [
  { id: 'low', label: 'Низкий', weight: 1 },
  { id: 'medium', label: 'Средний', weight: 2 },
  { id: 'high', label: 'Высокий', weight: 3 },
];
export const PRIORITY_BY_ID = Object.fromEntries(PRIORITIES.map((p) => [p.id, p]));

export const FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'active', label: 'Активные' },
  { id: 'done', label: 'Выполненные' },
  { id: 'overdue', label: 'Просроченные' },
];

export const SORTS = [
  { id: 'due', label: 'По сроку' },
  { id: 'priority', label: 'По приоритету' },
  { id: 'created', label: 'Сначала новые' },
];

export const OTHER_SUBJECT = 'Другое';
export const LIMITS = { title: 120, description: 2000, subject: 80 };

export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

// Просрочено — срок прошёл, а задание не отмечено. Срок «сегодня» ещё не просрочен.
export function taskStatus(task, today) {
  if (task.done) return 'done';
  return diffDays(parseISODate(task.due), today) < 0 ? 'overdue' : 'active';
}

export function validateTask(input) {
  const errors = {};
  const title = (input.title || '').trim();
  if (!title) errors.title = 'Введите название задания';
  else if (title.length > LIMITS.title) errors.title = `Не длиннее ${LIMITS.title} символов`;
  if (!(input.subject || '').trim()) errors.subject = 'Выберите предмет';
  if (!input.due) errors.due = 'Укажите дату сдачи';
  else if (!isValidISODate(input.due)) errors.due = 'Некорректная дата';
  if ((input.description || '').length > LIMITS.description) errors.description = `Не длиннее ${LIMITS.description} символов`;
  if (!PRIORITY_BY_ID[input.priority]) errors.priority = 'Выберите приоритет';
  return errors;
}

// Приводит задание из любого источника (форма, импорт) к одному виду.
// Возвращает null, если восстановить задание нельзя.
export function normalizeTask(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object') return null;
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, LIMITS.title) : '';
  const due = typeof raw.due === 'string' && isValidISODate(raw.due) ? raw.due : null;
  if (!title || !due) return null;
  const done = raw.done === true;
  const iso = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : newId(),
    title,
    subject: typeof raw.subject === 'string' && raw.subject.trim() ? raw.subject.trim().slice(0, LIMITS.subject) : OTHER_SUBJECT,
    description: typeof raw.description === 'string' ? raw.description.slice(0, LIMITS.description) : '',
    due,
    priority: PRIORITY_BY_ID[raw.priority] ? raw.priority : 'medium',
    done,
    createdAt: iso(raw.createdAt) || now.toISOString(),
    updatedAt: iso(raw.updatedAt) || iso(raw.createdAt) || now.toISOString(),
    completedAt: done ? iso(raw.completedAt) || now.toISOString() : null,
  };
}

export function matchesQuery(task, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [task.title, task.subject, task.description].some((s) => s && s.toLowerCase().includes(q));
}

export function filterTasks(tasks, { filter = 'all', query = '', subject = '' }, today) {
  return tasks.filter((t) => {
    if (subject && t.subject !== subject) return false;
    if (!matchesQuery(t, query)) return false;
    if (filter === 'all') return true;
    return taskStatus(t, today) === filter;
  });
}

export function sortTasks(tasks, sort, today) {
  const rank = { overdue: 0, active: 1, done: 2 };
  const byDue = (a, b) => a.due.localeCompare(b.due);
  const byPriority = (a, b) => PRIORITY_BY_ID[b.priority].weight - PRIORITY_BY_ID[a.priority].weight;
  const byCreated = (a, b) => b.createdAt.localeCompare(a.createdAt);
  const list = [...tasks];
  list.sort((a, b) => {
    // Выполненные всегда внизу: список — это то, что осталось сделать
    const r = rank[taskStatus(a, today)] - rank[taskStatus(b, today)];
    if (sort !== 'created' && r !== 0) return r;
    if (sort === 'priority') return byPriority(a, b) || byDue(a, b);
    if (sort === 'created') return byCreated(a, b);
    return byDue(a, b) || byPriority(a, b);
  });
  return list;
}

export function countByFilter(tasks, today) {
  const c = { all: tasks.length, active: 0, done: 0, overdue: 0 };
  for (const t of tasks) c[taskStatus(t, today)] += 1;
  return c;
}

// Ближайшие дедлайны: просроченные и активные, по сроку
export function upcomingDeadlines(tasks, today, limit = 5) {
  return sortTasks(tasks.filter((t) => !t.done), 'due', today).slice(0, limit);
}

export function computeStats(tasks, today) {
  const counts = countByFilter(tasks, today);
  const percent = counts.all ? Math.round((counts.done / counts.all) * 100) : 0;

  const bySubjectMap = new Map();
  for (const t of tasks) {
    const s = bySubjectMap.get(t.subject) || { subject: t.subject, total: 0, done: 0, overdue: 0 };
    s.total += 1;
    const st = taskStatus(t, today);
    if (st === 'done') s.done += 1;
    if (st === 'overdue') s.overdue += 1;
    bySubjectMap.set(t.subject, s);
  }
  const bySubject = [...bySubjectMap.values()].sort((a, b) => b.total - a.total || a.subject.localeCompare(b.subject, 'ru'));

  const byPriority = PRIORITIES.map((p) => ({
    ...p,
    active: tasks.filter((t) => t.priority === p.id && !t.done).length,
  }));

  // Выполнено по неделям: последние 8 недель с понедельника, текущая — последняя
  const monday = addDays(today, -(isoWeekday(today) - 1));
  const weekly = Array.from({ length: 8 }, (_, i) => {
    const from = addDays(monday, -7 * (7 - i));
    return { from, to: addDays(from, 6), count: 0 };
  });
  for (const t of tasks) {
    if (!t.done || !t.completedAt) continue;
    const d = new Date(t.completedAt);
    if (Number.isNaN(d.getTime())) continue;
    const idx = Math.floor(diffDays(d, weekly[0].from) / 7);
    if (idx >= 0 && idx < weekly.length) weekly[idx].count += 1;
  }

  return { counts, percent, bySubject, byPriority, weekly };
}

export function tasksOnDate(tasks, date) {
  const iso = toISODate(date);
  return tasks.filter((t) => t.due === iso);
}
