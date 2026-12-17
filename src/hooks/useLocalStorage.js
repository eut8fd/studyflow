import { useCallback, useEffect, useRef, useState } from 'react';
import { readRaw, writeRaw } from '../utils/storage.js';

function parse(raw, fallback) {
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

// Состояние, которое переживает перезагрузку. normalize проверяет данные при
// чтении (там может лежать что угодно), onError сообщает о сбое записи.
// Изменения из другой вкладки подхватываются через событие storage.
export function useLocalStorage(key, initial, { normalize = (v) => v, onError } = {}) {
  const lastSaved = useRef(undefined);
  const [value, setValue] = useState(() => {
    const raw = readRaw(key);
    lastSaved.current = raw;
    return normalize(parse(raw, initial));
  });
  const errorRef = useRef(onError);
  errorRef.current = onError;

  useEffect(() => {
    // Пишем только настоящие изменения: сравнение по тексту, а не по ссылке,
    // иначе значение из другой вкладки тут же записалось бы обратно
    const s = JSON.stringify(value);
    if (s === lastSaved.current) return;
    lastSaved.current = s;
    const err = writeRaw(key, s);
    if (err && errorRef.current) errorRef.current(err);
  }, [key, value]);

  const normalizeRef = useRef(normalize);
  normalizeRef.current = normalize;
  const initialRef = useRef(initial);
  initialRef.current = initial;

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key && e.key !== null) return;
      const raw = e.key === null ? null : e.newValue;
      const next = normalizeRef.current(parse(raw, initialRef.current));
      lastSaved.current = JSON.stringify(next);
      setValue(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  const reset = useCallback((next) => setValue(normalizeRef.current(next ?? initialRef.current)), []);
  return [value, setValue, reset];
}
