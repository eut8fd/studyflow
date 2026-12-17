// Учебные материалы: курсы → модули → уроки (с тестами) и задания с подсказками.
// Опубликованная версия лежит файлом content/courses.json рядом с сайтом: сервера
// нет, поэтому преподаватель готовит материалы в своём кабинете, скачивает файл
// и заменяет его в репозитории — после пересборки сайт обновляется у всех.

export const CONTENT_FORMAT = 'studyflow-courses';
export const CONTENT_VERSION = 1;
export const CONTENT_URL = 'content/courses.json';
export const CONTENT_FILE = 'courses.json';
export const MAX_CONTENT_BYTES = 5 * 1024 * 1024;

export const LIMITS = {
  title: 120,
  subject: 80,
  teacher: 80,
  summary: 300,
  description: 4000,
  body: 60000,
  url: 500,
  question: 500,
  option: 300,
  explain: 1000,
  hint: 1000,
  questions: 30,
  options: 6,
  hints: 10,
  links: 20,
  duration: 600,
};

export const LESSON_KINDS = [
  { value: 'lesson', label: 'Урок' },
  { value: 'extra', label: 'Дополнительная тема' },
];

const ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function text(v, max) {
  // Длинный текст в файле удобно писать массивом строк — принимаем и так
  const s = typeof v === 'string' ? v : Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join('\n') : '';
  return s.slice(0, max);
}
const line = (v, max) => text(v, max).replace(/\s+/g, ' ').trim();

export function newContentId(prefix) {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36).slice(-4)}${rnd}`;
}

// Id нужен стабильный: по нему хранится прогресс студента. Если в файле id нет
// или он повторяется, берём позицию — после правки файла прогресс не «переедет»
// на чужой урок, пока порядок тот же.
function uniqueIds(items, prefix) {
  const seen = new Set();
  return items.map((item, i) => {
    let id = typeof item.id === 'string' && ID_RE.test(item.id) ? item.id : `${prefix}${i + 1}`;
    while (seen.has(id)) id = `${id}-${i + 1}`;
    seen.add(id);
    return { ...item, id };
  });
}

// Ссылки из материалов открываются у всех студентов — только http(s)
export function safeUrl(value) {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  if (!v || v.length > LIMITS.url) return '';
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

// Видео с YouTube и Vimeo встраивается плеером, остальное — обычной ссылкой
export function videoEmbed(url) {
  const safe = safeUrl(url);
  if (!safe) return null;
  const u = new URL(safe);
  const host = u.hostname.replace(/^www\.|^m\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v');
    else {
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/);
      if (m) id = m[1];
    }
  }
  if (id && /^[\w-]{6,20}$/.test(id)) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}`, url: safe };
  if (host === 'vimeo.com') {
    const m = u.pathname.match(/^\/(\d{5,12})/);
    if (m) return { kind: 'vimeo', src: `https://player.vimeo.com/video/${m[1]}`, url: safe };
  }
  return { kind: 'link', src: null, url: safe };
}

function normalizeQuestion(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const q = line(raw.q ?? raw.question, LIMITS.question);
  const options = (Array.isArray(raw.options) ? raw.options : [])
    .map((o) => line(o, LIMITS.option))
    .filter(Boolean)
    .slice(0, LIMITS.options);
  const answer = Number.isInteger(raw.answer) ? raw.answer : -1;
  if (!q || options.length < 2 || answer < 0 || answer >= options.length) return null;
  return { id: raw.id, q, options, answer, explain: text(raw.explain, LIMITS.explain).trim() };
}

function normalizeLink(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const url = safeUrl(raw.url);
  if (!url) return null;
  return { title: line(raw.title, LIMITS.title) || url, url };
}

function normalizeLesson(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = line(raw.title, LIMITS.title);
  if (!title) return null;
  const duration = Number.isFinite(raw.duration) ? Math.min(LIMITS.duration, Math.max(0, Math.round(raw.duration))) : 0;
  return {
    id: raw.id,
    title,
    kind: raw.kind === 'extra' ? 'extra' : 'lesson',
    duration,
    summary: line(raw.summary, LIMITS.summary),
    video: safeUrl(raw.video),
    body: text(raw.body, LIMITS.body).replace(/\s+$/, ''),
    links: (Array.isArray(raw.links) ? raw.links : []).map(normalizeLink).filter(Boolean).slice(0, LIMITS.links),
    quiz: uniqueIds((Array.isArray(raw.quiz) ? raw.quiz : []).map(normalizeQuestion).filter(Boolean).slice(0, LIMITS.questions), 'q'),
  };
}

function normalizeModule(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: raw.id,
    title: line(raw.title, LIMITS.title) || 'Модуль',
    lessons: uniqueIds((Array.isArray(raw.lessons) ? raw.lessons : []).map(normalizeLesson).filter(Boolean), 'l'),
  };
}

function normalizeAssignment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = line(raw.title, LIMITS.title);
  if (!title) return null;
  return {
    id: raw.id,
    title,
    description: text(raw.description, LIMITS.description).replace(/\s+$/, ''),
    lessonId: typeof raw.lessonId === 'string' && ID_RE.test(raw.lessonId) ? raw.lessonId : '',
    due: typeof raw.due === 'string' && DATE_RE.test(raw.due) ? raw.due : '',
    hints: (Array.isArray(raw.hints) ? raw.hints : [])
      .map((h) => text(h, LIMITS.hint).trim())
      .filter(Boolean)
      .slice(0, LIMITS.hints),
  };
}

function normalizeCourse(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = line(raw.title, LIMITS.title);
  if (!title) return null;
  const modules = uniqueIds((Array.isArray(raw.modules) ? raw.modules : []).map(normalizeModule).filter(Boolean), 'm');
  // Урок ищется по id внутри курса, поэтому id уроков уникальны на весь курс
  const seen = new Set();
  for (const m of modules) {
    m.lessons = m.lessons.map((l, i) => {
      let id = l.id;
      while (seen.has(id)) id = `${id}-${m.id}-${i + 1}`;
      seen.add(id);
      return { ...l, id };
    });
  }
  const assignments = uniqueIds((Array.isArray(raw.assignments) ? raw.assignments : []).map(normalizeAssignment).filter(Boolean), 'a').map((a) =>
    seen.has(a.lessonId) ? a : { ...a, lessonId: '' },
  );
  return {
    id: raw.id,
    title,
    subject: line(raw.subject, LIMITS.subject) || 'Другое',
    teacher: line(raw.teacher, LIMITS.teacher),
    description: text(raw.description, LIMITS.description).trim(),
    example: raw.example === true,
    modules,
    assignments,
  };
}

// Нестрогая проверка: битые части отбрасываются, остальное показывается.
// Бросает ошибку, только если это вообще не файл курсов.
export function normalizeContent(raw) {
  if (Array.isArray(raw)) raw = { courses: raw };
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.courses)) throw new Error('В файле нет списка курсов');
  if (raw.format && raw.format !== CONTENT_FORMAT) throw new Error('Это файл другого приложения, а не курсы StudyFlow');
  if (raw.version && raw.version > CONTENT_VERSION) throw new Error('Файл создан более новой версией StudyFlow');
  return {
    format: CONTENT_FORMAT,
    version: CONTENT_VERSION,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
    courses: uniqueIds(raw.courses.map(normalizeCourse).filter(Boolean), 'c'),
  };
}

export function parseContent(textValue) {
  let data;
  try {
    data = JSON.parse(textValue);
  } catch {
    throw new Error('Файл курсов не является корректным JSON');
  }
  return normalizeContent(data);
}

export const EMPTY_CONTENT = { format: CONTENT_FORMAT, version: CONTENT_VERSION, updatedAt: null, courses: [] };

export function serializeContent(content) {
  return JSON.stringify({ format: CONTENT_FORMAT, version: CONTENT_VERSION, updatedAt: new Date().toISOString(), courses: content.courses }, null, 2);
}

// Сравнение без даты обновления: важны только сами курсы
export function sameCourses(a, b) {
  return JSON.stringify(a?.courses || []) === JSON.stringify(b?.courses || []);
}

export function findCourse(content, id) {
  return content?.courses.find((c) => c.id === id) || null;
}

export function allLessons(course) {
  const out = [];
  for (const m of course.modules) for (const l of m.lessons) out.push({ ...l, moduleId: m.id, moduleTitle: m.title });
  return out;
}

export const mainLessons = (course) => allLessons(course).filter((l) => l.kind === 'lesson');
export const extraLessons = (course) => allLessons(course).filter((l) => l.kind === 'extra');

// Урок и соседи: «назад / дальше» ходят по урокам того же вида —
// дополнительные темы не встают в середину основной программы
export function locateLesson(course, lessonId) {
  const lessons = allLessons(course);
  const lesson = lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  const same = lessons.filter((l) => l.kind === lesson.kind);
  const i = same.findIndex((l) => l.id === lessonId);
  return { lesson, index: i, count: same.length, prev: same[i - 1] || null, next: same[i + 1] || null };
}

export const lessonKey = (courseId, lessonId) => `${courseId}/${lessonId}`;
export const assignmentKey = (courseId, assignmentId) => `${courseId}/${assignmentId}`;

export function courseStats(course) {
  const lessons = allLessons(course);
  return {
    lessons: lessons.filter((l) => l.kind === 'lesson').length,
    extras: lessons.filter((l) => l.kind === 'extra').length,
    assignments: course.assignments.length,
    quizzes: lessons.filter((l) => l.quiz.length).length,
    minutes: lessons.filter((l) => l.kind === 'lesson').reduce((s, l) => s + l.duration, 0),
  };
}

export function contentSubjects(content) {
  return [...new Set((content?.courses || []).map((c) => c.subject))].sort((a, b) => a.localeCompare(b, 'ru'));
}

// Поиск по курсам и урокам — для каталога и быстрого поиска
export function searchLessons(content, query, limit = 8) {
  const q = query.trim().toLowerCase();
  if (!q || !content) return [];
  const out = [];
  for (const c of content.courses) {
    for (const l of allLessons(c)) {
      if (`${l.title} ${l.summary}`.toLowerCase().includes(q)) out.push({ course: c, lesson: l });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

export function moveItem(list, index, delta) {
  const j = index + delta;
  if (j < 0 || j >= list.length) return list;
  const next = list.slice();
  [next[index], next[j]] = [next[j], next[index]];
  return next;
}

export const blankCourse = (subject = '') => ({
  id: newContentId('c'),
  title: '',
  subject,
  teacher: '',
  description: '',
  example: false,
  modules: [{ id: newContentId('m'), title: 'Модуль 1', lessons: [] }],
  assignments: [],
});
export const blankModule = (n) => ({ id: newContentId('m'), title: `Модуль ${n}`, lessons: [] });
export const blankLesson = (kind = 'lesson') => ({ id: newContentId('l'), title: '', kind, duration: 0, summary: '', video: '', body: '', links: [], quiz: [] });
export const blankQuestion = () => ({ id: newContentId('q'), q: '', options: ['', ''], answer: 0, explain: '' });
export const blankAssignment = () => ({ id: newContentId('a'), title: '', description: '', lessonId: '', due: '', hints: [] });

// Проверки форм преподавателя: возвращают { поле: текст ошибки }
export function validateCourseInfo(c) {
  const e = {};
  if (!c.title.trim()) e.title = 'Введите название курса';
  if (!c.subject.trim()) e.subject = 'Выберите предмет';
  return e;
}

export function validateLesson(l) {
  const e = {};
  if (!l.title.trim()) e.title = 'Введите название';
  if (l.video.trim() && !safeUrl(l.video)) e.video = 'Нужна ссылка, начинающаяся с https://';
  l.links.forEach((k, i) => {
    if (!safeUrl(k.url)) e[`link-${i}`] = 'Нужна ссылка, начинающаяся с https://';
  });
  l.quiz.forEach((q, i) => {
    const filled = q.options.filter((o) => o.trim());
    if (!q.q.trim()) e[`q-${i}`] = 'Введите вопрос';
    else if (filled.length < 2) e[`q-${i}`] = 'Нужно хотя бы два варианта ответа';
    else if (!q.options[q.answer]?.trim()) e[`q-${i}`] = 'Отметьте правильный вариант';
  });
  return e;
}

export function validateAssignment(a) {
  const e = {};
  if (!a.title.trim()) e.title = 'Введите название задания';
  if (a.due && !DATE_RE.test(a.due)) e.due = 'Некорректная дата';
  return e;
}

// Вопрос теста после редактирования: пустые варианты убираются, номер
// правильного ответа сдвигается вместе с ними
export function cleanQuestion(q) {
  const kept = [];
  let answer = 0;
  q.options.forEach((o, i) => {
    if (!o.trim()) return;
    if (i === q.answer) answer = kept.length;
    kept.push(o.trim());
  });
  return { ...q, q: q.q.trim(), options: kept, answer, explain: q.explain.trim() };
}
