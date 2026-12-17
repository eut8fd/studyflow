// Работа с датами без часовых поясов: учебный день — это календарная дата,
// а не момент времени. Разницу в днях считаем через Date.UTC, иначе переход
// на летнее время (в других странах) сдвигает её на час и ломает деление на 7.

export const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];
export const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];
export const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
// Индекс 1 — понедельник … 7 — воскресенье (ISO)
export const WEEKDAYS = ['', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
export const WEEKDAYS_SHORT = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WEEKDAYS_LOWER = ['', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];

const pad = (n) => String(n).padStart(2, '0');

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isValidISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISODate(s);
  return toISODate(d) === s;
}

// Полночь местного времени
export function parseISODate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dayIndex(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
}

export function diffDays(a, b) {
  return dayIndex(a) - dayIndex(b);
}

export function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

export function isoWeekday(date) {
  return ((date.getDay() + 6) % 7) + 1;
}

export function isSameDay(a, b) {
  return diffDays(a, b) === 0;
}

// Сетка месяца: 6 недель с понедельника, как в любом календаре
export function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const start = addDays(first, -(isoWeekday(first) - 1));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function minutesOf(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function minutesNow(date) {
  return date.getHours() * 60 + date.getMinutes();
}

// --- форматирование -------------------------------------------------------

export function formatDayMonth(date) {
  return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]}`;
}

export function formatShort(date) {
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatFull(date) {
  return `${WEEKDAYS_LOWER[isoWeekday(date)]}, ${date.getDate()} ${MONTHS_GEN[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatWithWeekday(date) {
  return `${WEEKDAYS_SHORT[isoWeekday(date)]}, ${formatDayMonth(date)}`;
}

export function formatDuration(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h < 24) return r ? `${h} ч ${r} мин` : `${h} ч`;
  const d = Math.floor(h / 24);
  return `${d} ${plural(d, ['день', 'дня', 'дней'])}`;
}

export function plural(n, forms) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b === 1) return forms[0];
  if (b > 1 && b < 5) return forms[1];
  return forms[2];
}

export function pluralize(n, forms) {
  return `${n} ${plural(n, forms)}`;
}

export function greeting(date) {
  const h = date.getHours();
  if (h < 5) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

// Срок задания относительно сегодняшнего дня: подпись и оттенок
export function relativeDue(dueISO, today) {
  const diff = diffDays(parseISODate(dueISO), today);
  if (diff < 0) {
    const n = -diff;
    return { label: n === 1 ? 'Просрочено на 1 день' : `Просрочено на ${pluralize(n, ['день', 'дня', 'дней'])}`, tone: 'danger', diff };
  }
  if (diff === 0) return { label: 'Сегодня', tone: 'warning', diff };
  if (diff === 1) return { label: 'Завтра', tone: 'warning', diff };
  if (diff < 7) return { label: `Через ${pluralize(diff, ['день', 'дня', 'дней'])}`, tone: 'neutral', diff };
  return { label: formatDayMonth(parseISODate(dueISO)), tone: 'neutral', diff };
}
