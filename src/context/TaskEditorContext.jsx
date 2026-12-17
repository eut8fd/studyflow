import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { TaskFormModal } from '../components/tasks/TaskFormModal.jsx';

// Одна форма задания на всё приложение: её открывают с главной, из
// расписания, календаря и списка заданий — с заранее подставленными полями
const TaskEditorCtx = createContext(null);

export function TaskEditorProvider({ children }) {
  const [state, setState] = useState(null);
  const [seq, setSeq] = useState(0);

  const openCreate = useCallback((defaults = {}) => {
    setSeq((n) => n + 1);
    setState({ mode: 'create', defaults });
  }, []);
  const openEdit = useCallback((task) => {
    setSeq((n) => n + 1);
    setState({ mode: 'edit', task });
  }, []);
  const close = useCallback(() => setState(null), []);

  const value = useMemo(() => ({ openCreate, openEdit, close }), [openCreate, openEdit, close]);
  return (
    <TaskEditorCtx.Provider value={value}>
      {children}
      {state && <TaskFormModal key={seq} mode={state.mode} task={state.task} defaults={state.defaults} onClose={close} />}
    </TaskEditorCtx.Provider>
  );
}

export function useTaskEditor() {
  return useContext(TaskEditorCtx);
}
