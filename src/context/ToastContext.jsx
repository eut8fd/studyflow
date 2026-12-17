import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ToastViewport } from '../components/ui/ToastViewport.jsx';

const ToastCtx = createContext(null);
const LEAVE_MS = 220;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seq = useRef(0);
  const timers = useRef(new Map());

  const remove = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    // Сначала анимация ухода, потом удаление из списка
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), LEAVE_MS);
  }, []);

  const show = useCallback(
    (opts) => {
      seq.current += 1;
      const id = seq.current;
      const toast = { id, type: 'success', duration: opts.type === 'error' ? 6000 : 3500, ...opts };
      // Не больше четырёх одновременно: старые уступают место
      setToasts((list) => [...list.filter((t) => !t.leaving).slice(-3), toast]);
      if (toast.duration) timers.current.set(id, setTimeout(() => remove(id), toast.duration));
      return id;
    },
    [remove],
  );

  const api = useMemo(
    () => ({
      show,
      dismiss: remove,
      success: (title, opts) => show({ ...opts, type: 'success', title }),
      error: (title, opts) => show({ ...opts, type: 'error', title }),
      info: (title, opts) => show({ ...opts, type: 'info', title }),
    }),
    [show, remove],
  );

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={remove} />
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast вне ToastProvider');
  return ctx;
}
