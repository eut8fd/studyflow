import { allLessons, assignmentKey, lessonKey, mainLessons } from './content.js';

// Прогресс студента хранится в браузере по ключу «курс/урок». Материалы могут
// измениться после публикации — записи о пропавших уроках просто не видны.

export const PASS_PERCENT = 70;

export const EMPTY_PROGRESS = { lessons: {}, assignments: {}, hints: {}, last: null };

const isIso = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const KEY_RE = /^[\w-]{1,64}\/[\w-]{1,64}$/;

export function normalizeProgress(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const lessons = {};
  for (const [k, v] of Object.entries(p.lessons && typeof p.lessons === 'object' ? p.lessons : {})) {
    if (!KEY_RE.test(k) || !v || typeof v !== 'object') continue;
    const entry = { done: v.done === true, at: isIso(v.at) ? v.at : null };
    const q = v.quiz;
    if (q && Number.isInteger(q.score) && Number.isInteger(q.total) && q.total > 0 && q.score >= 0 && q.score <= q.total) {
      entry.quiz = { score: q.score, total: q.total, best: Number.isInteger(q.best) ? Math.min(q.total, Math.max(q.best, q.score)) : q.score, at: isIso(q.at) ? q.at : null };
    }
    lessons[k] = entry;
  }
  const assignments = {};
  for (const [k, v] of Object.entries(p.assignments && typeof p.assignments === 'object' ? p.assignments : {})) {
    if (!KEY_RE.test(k) || !v || typeof v !== 'object') continue;
    assignments[k] = { done: v.done === true, at: isIso(v.at) ? v.at : null, taskId: typeof v.taskId === 'string' ? v.taskId.slice(0, 80) : null };
  }
  const hints = {};
  for (const [k, v] of Object.entries(p.hints && typeof p.hints === 'object' ? p.hints : {})) {
    if (KEY_RE.test(k) && Number.isInteger(v) && v > 0) hints[k] = Math.min(v, 20);
  }
  const last =
    p.last && typeof p.last === 'object' && typeof p.last.course === 'string' && typeof p.last.lesson === 'string' && KEY_RE.test(`${p.last.course}/${p.last.lesson}`)
      ? { course: p.last.course, lesson: p.last.lesson, at: isIso(p.last.at) ? p.last.at : null }
      : null;
  return { lessons, assignments, hints, last };
}

export const lessonState = (progress, courseId, lessonId) => progress.lessons[lessonKey(courseId, lessonId)] || null;
export const isLessonDone = (progress, courseId, lessonId) => !!progress.lessons[lessonKey(courseId, lessonId)]?.done;
export const assignmentState = (progress, courseId, id) => progress.assignments[assignmentKey(courseId, id)] || null;

export function quizPercent(q) {
  return q && q.total ? Math.round((q.score / q.total) * 100) : null;
}

// Прогресс курса считается по основным урокам: дополнительные темы —
// для тех, кому нужно разобраться глубже, и проценты не портят
export function courseProgress(course, progress) {
  const main = mainLessons(course);
  const done = main.filter((l) => isLessonDone(progress, course.id, l.id)).length;
  const quizzes = allLessons(course)
    .map((l) => lessonState(progress, course.id, l.id)?.quiz)
    .filter(Boolean);
  const touched = allLessons(course).some((l) => lessonState(progress, course.id, l.id));
  const assignmentsDone = course.assignments.filter((a) => assignmentState(progress, course.id, a.id)?.done).length;
  return {
    done,
    total: main.length,
    percent: main.length ? Math.round((done / main.length) * 100) : 0,
    started: touched || assignmentsDone > 0,
    completed: main.length > 0 && done === main.length,
    next: main.find((l) => !isLessonDone(progress, course.id, l.id)) || null,
    quizAvg: quizzes.length ? Math.round(quizzes.reduce((s, q) => s + quizPercent(q), 0) / quizzes.length) : null,
    assignmentsDone,
  };
}

// «Продолжить обучение»: последний открытый урок, а если он пройден —
// следующий непройденный в том же курсе
export function continuePoint(content, progress) {
  if (!content || !progress.last) return null;
  const course = content.courses.find((c) => c.id === progress.last.course);
  if (!course) return null;
  const lessons = allLessons(course);
  const last = lessons.find((l) => l.id === progress.last.lesson);
  if (!last) return null;
  const cp = courseProgress(course, progress);
  const lesson = isLessonDone(progress, course.id, last.id) ? cp.next : last;
  if (!lesson) return { course, lesson: null, progress: cp };
  return { course, lesson, progress: cp };
}

export function learningTotals(content, progress) {
  const courses = content?.courses || [];
  let lessons = 0;
  let done = 0;
  const quizzes = [];
  for (const c of courses) {
    const p = courseProgress(c, progress);
    lessons += p.total;
    done += p.done;
    for (const l of allLessons(c)) {
      const q = lessonState(progress, c.id, l.id)?.quiz;
      if (q) quizzes.push(quizPercent(q));
    }
  }
  return {
    courses: courses.length,
    started: courses.filter((c) => courseProgress(c, progress).started).length,
    lessons,
    done,
    quizzes: quizzes.length,
    quizAvg: quizzes.length ? Math.round(quizzes.reduce((s, x) => s + x, 0) / quizzes.length) : null,
  };
}

// Результат теста: ответы — номера выбранных вариантов (или null)
export function gradeQuiz(quiz, answers) {
  let score = 0;
  const results = quiz.map((q, i) => {
    const ok = answers[i] === q.answer;
    if (ok) score += 1;
    return { ok, chosen: answers[i] ?? null };
  });
  return { score, total: quiz.length, percent: quiz.length ? Math.round((score / quiz.length) * 100) : 0, results };
}
