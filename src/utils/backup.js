import { normalizeProgress } from './learning.js';
import { normalizeSettings } from './settings.js';
import { normalizeTask } from './tasks.js';

export const BACKUP_FORMAT = 'studyflow-college';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

// Ключ ИИ-помощника в копию не попадает: файл легко отправить кому-то
export function buildBackup({ settings, tasks, notifications, learning }) {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    settings,
    tasks,
    notifications,
    ...(learning ? { learning } : {}),
  };
}

export function backupFileName(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `studyflow-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

// Разбирает файл резервной копии. Бросает Error с понятным человеку текстом.
// Принимает и голый массив заданий — так проще перенести список из другого места.
export function parseBackup(text, { groups = [] } = {}) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Файл не является корректным JSON');
  }
  if (Array.isArray(data)) data = { tasks: data };
  if (!data || typeof data !== 'object') throw new Error('В файле нет данных StudyFlow');
  if (data.format && data.format !== BACKUP_FORMAT) throw new Error('Это резервная копия другого приложения');
  if (data.version && data.version > BACKUP_VERSION) throw new Error('Файл создан более новой версией приложения');

  const hasTasks = Array.isArray(data.tasks);
  const hasSettings = data.settings && typeof data.settings === 'object';
  const hasLearning = data.learning && typeof data.learning === 'object' && !Array.isArray(data.learning);
  if (!hasTasks && !hasSettings && !hasLearning) throw new Error('В файле нет ни заданий, ни настроек');

  const tasks = [];
  const seen = new Set();
  let skipped = 0;
  for (const raw of hasTasks ? data.tasks : []) {
    const t = normalizeTask(raw);
    if (!t || seen.has(t.id)) {
      skipped += 1;
      continue;
    }
    seen.add(t.id);
    tasks.push(t);
  }

  const notifications =
    data.notifications && Array.isArray(data.notifications.read)
      ? { read: data.notifications.read.filter((x) => typeof x === 'string').slice(0, 500) }
      : null;

  return {
    tasks: hasTasks ? tasks : null,
    settings: hasSettings ? normalizeSettings({ ...data.settings, onboarded: true }, groups) : null,
    notifications,
    learning: hasLearning ? normalizeProgress(data.learning) : null,
    skipped,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null,
  };
}

// Объединение: задания из файла заменяют одноимённые (по id), остальные добавляются
export function mergeTasks(current, incoming) {
  const map = new Map(current.map((t) => [t.id, t]));
  for (const t of incoming) map.set(t.id, t);
  return [...map.values()];
}
