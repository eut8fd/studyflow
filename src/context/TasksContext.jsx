import { createContext, useCallback, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { KEYS } from '../utils/storage.js';
import { newId, normalizeTask } from '../utils/tasks.js';
import { useToast } from './ToastContext.jsx';

const TasksCtx = createContext(null);
const EMPTY = [];

// В хранилище могло попасть что угодно (ручная правка, старая версия):
// битые записи отбрасываем, а не роняем приложение
const normalize = (v) => (Array.isArray(v) ? v.map((t) => normalizeTask(t)).filter(Boolean) : []);

export function TasksProvider({ children }) {
  const toast = useToast();
  const [tasks, setTasks] = useLocalStorage(KEYS.tasks, EMPTY, {
    normalize,
    onError: (msg) => toast.error('Задания не сохранены', { text: msg }),
  });

  const addTask = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const task = normalizeTask({ ...input, id: newId(), createdAt: now, updatedAt: now, completedAt: input.done ? now : null });
      if (task) setTasks((list) => [task, ...list]);
      return task;
    },
    [setTasks],
  );

  const updateTask = useCallback(
    (id, patch) =>
      setTasks((list) =>
        list.map((t) => {
          if (t.id !== id) return t;
          const now = new Date().toISOString();
          const next = { ...t, ...patch, id, updatedAt: now };
          // Время выполнения — для статистики «выполнено по неделям»
          if (patch.done === true && !t.done) next.completedAt = now;
          if (patch.done === false) next.completedAt = null;
          return normalizeTask(next) || t;
        }),
      ),
    [setTasks],
  );

  const toggleTask = useCallback(
    (id) => {
      const t = tasks.find((x) => x.id === id);
      if (t) updateTask(id, { done: !t.done });
      return t ? !t.done : null;
    },
    [tasks, updateTask],
  );

  const deleteTask = useCallback((id) => setTasks((list) => list.filter((t) => t.id !== id)), [setTasks]);
  const clearCompleted = useCallback(() => setTasks((list) => list.filter((t) => !t.done)), [setTasks]);
  const replaceTasks = useCallback((list) => setTasks(normalize(list)), [setTasks]);

  const value = useMemo(
    () => ({ tasks, addTask, updateTask, toggleTask, deleteTask, clearCompleted, replaceTasks }),
    [tasks, addTask, updateTask, toggleTask, deleteTask, clearCompleted, replaceTasks],
  );
  return <TasksCtx.Provider value={value}>{children}</TasksCtx.Provider>;
}

export function useTasks() {
  return useContext(TasksCtx);
}
