import { DEFAULT_GROUP } from '../data/scheduleConfig.js';
import { ACCENTS } from './colors.js';

export const THEMES = [
  { id: 'light', label: 'Светлая' },
  { id: 'dark', label: 'Тёмная' },
  { id: 'system', label: 'Как в системе' },
];

export const DEFAULT_SETTINGS = {
  name: '',
  group: DEFAULT_GROUP,
  theme: 'light',
  accent: ACCENTS[0].value,
  density: 'comfortable', // comfortable | compact
  motion: true,
  colorBy: 'subject', // subject | type
  showTeacher: true,
  scheduleView: 'grid', // grid | list
  role: 'student', // student | teacher — преподаватель видит свой кабинет
  onboarded: false,
};

export const ROLES = [
  { value: 'student', label: 'Студент' },
  { value: 'teacher', label: 'Преподаватель' },
];

const pick = (v, allowed, def) => (allowed.includes(v) ? v : def);

// Настройки могут прийти из старой версии или из импортированного файла:
// неизвестные поля отбрасываем, неверные значения заменяем значениями по умолчанию
export function normalizeSettings(raw, groups = []) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const d = DEFAULT_SETTINGS;
  return {
    name: typeof s.name === 'string' ? s.name.trim().slice(0, 40) : d.name,
    group: typeof s.group === 'string' && (!groups.length || groups.includes(s.group)) ? s.group : d.group,
    theme: pick(s.theme, THEMES.map((t) => t.id), d.theme),
    accent: typeof s.accent === 'string' && /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : d.accent,
    density: pick(s.density, ['comfortable', 'compact'], d.density),
    motion: typeof s.motion === 'boolean' ? s.motion : d.motion,
    colorBy: pick(s.colorBy, ['subject', 'type'], d.colorBy),
    showTeacher: typeof s.showTeacher === 'boolean' ? s.showTeacher : d.showTeacher,
    scheduleView: pick(s.scheduleView, ['grid', 'list'], d.scheduleView),
    role: pick(s.role, ['student', 'teacher'], d.role),
    onboarded: s.onboarded === true,
  };
}

export function displayName(settings) {
  return settings.name || (settings.role === 'teacher' ? 'Преподаватель' : 'Студент');
}

export function initials(name) {
  const parts = (name || 'Студент').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || 'С') + (parts[1]?.[0] || '')).toUpperCase();
}
