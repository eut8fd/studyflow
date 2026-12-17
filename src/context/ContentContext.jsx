import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { CONTENT_URL, EMPTY_CONTENT, normalizeContent, parseContent, sameCourses } from '../utils/content.js';
import { KEYS } from '../utils/storage.js';
import { useSettings } from './SettingsContext.jsx';
import { useToast } from './ToastContext.jsx';

const ContentCtx = createContext(null);

// Черновик мог сохраниться старой версией или быть испорчен — тогда его нет
function normalizeDraft(v) {
  if (!v) return null;
  try {
    return normalizeContent(v);
  } catch {
    return null;
  }
}

// Опубликованные материалы — файл рядом с сайтом, грузится при открытии.
// Черновик преподавателя живёт в его браузере до публикации; пока он есть,
// преподаватель видит курсы так, как их увидят студенты после публикации.
export function ContentProvider({ children }) {
  const toast = useToast();
  const { settings } = useSettings();
  const [published, setPublished] = useState({ status: 'loading', content: null, error: null });

  const load = useCallback(() => {
    setPublished((p) => ({ ...p, status: 'loading', error: null }));
    // Адрес относительно страницы: сайт может лежать в подпапке (GitHub Pages)
    fetch(new URL(CONTENT_URL, document.baseURI), { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(r.status === 404 ? 'Файл content/courses.json не найден на сайте' : `Сайт ответил ошибкой ${r.status}`);
        return r.text();
      })
      .then((text) => setPublished({ status: 'ready', content: parseContent(text), error: null }))
      .catch((error) => setPublished({ status: 'error', content: null, error }));
  }, []);

  useEffect(load, [load]);

  const [draft, setDraft] = useLocalStorage(KEYS.teacher, null, {
    normalize: normalizeDraft,
    onError: (msg) => toast.error('Черновик не сохранён', { text: msg }),
  });

  const isTeacher = settings.role === 'teacher';
  const viewingDraft = isTeacher && !!draft;
  const content = viewingDraft ? draft : published.content;
  const status = content ? 'ready' : published.status;

  // Изменения черновика: функция получает копию и меняет её как удобно
  const editDraft = useCallback(
    (fn) =>
      setDraft((d) => {
        const base = structuredClone(d || published.content || EMPTY_CONTENT);
        // Стрелка вида (d) => d.list.push(x) вернёт число — его не берём
        const next = fn(base);
        return next && typeof next === 'object' ? next : base;
      }),
    [setDraft, published.content],
  );

  const value = useMemo(
    () => ({
      status,
      content,
      published: published.content,
      error: published.error,
      reload: load,
      draft,
      viewingDraft,
      hasChanges: !!draft && !sameCourses(draft, published.content),
      editDraft,
      replaceDraft: (next) => setDraft(next ? normalizeContent(next) : null),
      discardDraft: () => setDraft(null),
    }),
    [status, content, published.content, published.error, load, draft, viewingDraft, editDraft, setDraft],
  );
  return <ContentCtx.Provider value={value}>{children}</ContentCtx.Provider>;
}

export function useContent() {
  return useContext(ContentCtx);
}
