import { createContext, useCallback, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { assignmentKey, lessonKey } from '../utils/content.js';
import { EMPTY_PROGRESS, normalizeProgress } from '../utils/learning.js';
import { KEYS } from '../utils/storage.js';
import { useToast } from './ToastContext.jsx';

const LearningCtx = createContext(null);

// Прогресс по курсам: пройденные уроки, результаты тестов, открытые
// подсказки и отметки о заданиях. Живёт в браузере студента.
export function LearningProvider({ children }) {
  const toast = useToast();
  const [progress, setProgress, resetProgress] = useLocalStorage(KEYS.learning, EMPTY_PROGRESS, {
    normalize: normalizeProgress,
    onError: (msg) => toast.error('Прогресс не сохранён', { text: msg }),
  });

  const patchLesson = useCallback(
    (courseId, lessonId, patch) =>
      setProgress((p) => {
        const k = lessonKey(courseId, lessonId);
        return { ...p, lessons: { ...p.lessons, [k]: { done: false, at: null, ...p.lessons[k], ...patch } } };
      }),
    [setProgress],
  );

  const setLessonDone = useCallback(
    (courseId, lessonId, done) => patchLesson(courseId, lessonId, { done, at: done ? new Date().toISOString() : null }),
    [patchLesson],
  );

  const saveQuiz = useCallback(
    (courseId, lessonId, { score, total }) =>
      setProgress((p) => {
        const k = lessonKey(courseId, lessonId);
        const prev = p.lessons[k];
        const best = Math.max(score, prev?.quiz?.best ?? 0);
        return { ...p, lessons: { ...p.lessons, [k]: { done: false, at: null, ...prev, quiz: { score, total, best, at: new Date().toISOString() } } } };
      }),
    [setProgress],
  );

  // Последний открытый урок — для кнопки «Продолжить обучение»
  const touchLesson = useCallback(
    (courseId, lessonId) =>
      setProgress((p) => (p.last?.course === courseId && p.last?.lesson === lessonId ? p : { ...p, last: { course: courseId, lesson: lessonId, at: new Date().toISOString() } })),
    [setProgress],
  );

  const openHint = useCallback(
    (courseId, id) =>
      setProgress((p) => {
        const k = assignmentKey(courseId, id);
        return { ...p, hints: { ...p.hints, [k]: (p.hints[k] || 0) + 1 } };
      }),
    [setProgress],
  );

  const patchAssignment = useCallback(
    (courseId, id, patch) =>
      setProgress((p) => {
        const k = assignmentKey(courseId, id);
        return { ...p, assignments: { ...p.assignments, [k]: { done: false, at: null, taskId: null, ...p.assignments[k], ...patch } } };
      }),
    [setProgress],
  );

  const setAssignmentDone = useCallback(
    (courseId, id, done) => patchAssignment(courseId, id, { done, at: done ? new Date().toISOString() : null }),
    [patchAssignment],
  );

  const value = useMemo(
    () => ({
      progress,
      setLessonDone,
      saveQuiz,
      touchLesson,
      openHint,
      setAssignmentDone,
      linkTask: (courseId, id, taskId) => patchAssignment(courseId, id, { taskId }),
      replace: (next) => setProgress(normalizeProgress(next)),
      reset: () => resetProgress(EMPTY_PROGRESS),
    }),
    [progress, setLessonDone, saveQuiz, touchLesson, openHint, setAssignmentDone, patchAssignment, setProgress, resetProgress],
  );
  return <LearningCtx.Provider value={value}>{children}</LearningCtx.Provider>;
}

export function useLearning() {
  return useContext(LearningCtx);
}
