// Цвета предметов закреплены за названием, а не за порядком: смена группы
// или фильтр не перекрашивают уже знакомые предметы.
const SUBJECT_COLORS = {
  'Учебная практика': '#7257D9',
  'Физика': '#2563EB',
  'Математика': '#E11D48',
  'Химия': '#16A34A',
  'Информатика': '#0891B2',
  'История Казахстана': '#B45309',
  'Иностранный язык': '#DB2777',
  'Русский язык': '#9333EA',
  'Русский язык и литература': '#9333EA',
  'Казахский язык и литература': '#65A30D',
  'Казахский язык': '#65A30D',
  'Начальная военная и технологическая подготовка': '#475569',
  'Физическая культура': '#EA580C',
  'Вайбкодинг': '#0D9488',
  'UI/UX-дизайн': '#C026D3',
  'Диджитал-маркетинг': '#CA8A04',
  'QA-тестирование': '#4F46E5',
  'Продакт-менеджмент': '#0EA5E9',
};

const FALLBACK = ['#7257D9', '#2563EB', '#E11D48', '#16A34A', '#0891B2', '#B45309', '#DB2777', '#EA580C', '#0D9488', '#C026D3'];

export const TYPE_COLORS = {
  'Лекция': '#2563EB',
  'Практика': '#16A34A',
  'Лаборатория': '#9333EA',
  'Физкультура': '#EA580C',
  'СРОП': '#0D9488',
  'Ментор': '#CA8A04',
  'Занятие': '#64748B',
};

export const NEUTRAL = '#8A8FA0';

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function subjectColor(subject) {
  if (!subject) return NEUTRAL;
  return SUBJECT_COLORS[subject] || FALLBACK[hash(subject) % FALLBACK.length];
}

export function lessonColor(lesson, colorBy) {
  return colorBy === 'type' ? TYPE_COLORS[lesson.type] || NEUTRAL : subjectColor(lesson.subject);
}

export const ACCENTS = [
  { value: '#7257D9', label: 'Фиолетовый' },
  { value: '#2F6FEB', label: 'Синий' },
  { value: '#0E9F6E', label: 'Изумрудный' },
  { value: '#D9467A', label: 'Малиновый' },
  { value: '#E8710A', label: 'Оранжевый' },
];
