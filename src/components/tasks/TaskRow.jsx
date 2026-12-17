import { useState } from 'react';
import { CalendarDays, Check, Flag, Pencil, Trash2 } from 'lucide-react';
import { useClock } from '../../context/ClockContext.jsx';
import { useTaskEditor } from '../../context/TaskEditorContext.jsx';
import { useTasks } from '../../context/TasksContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { relativeDue } from '../../utils/date.js';
import { subjectColor } from '../../utils/colors.js';
import { PRIORITY_BY_ID, taskStatus } from '../../utils/tasks.js';
import { SubjectTag } from '../ui/Badge.jsx';
import { IconButton } from '../ui/Button.jsx';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';

export function PriorityMark({ priority, withLabel = true }) {
  const p = PRIORITY_BY_ID[priority];
  return (
    <span className={`prio prio--${priority}`} title={`Приоритет: ${p.label.toLowerCase()}`}>
      <Flag size={12} aria-hidden />
      {withLabel ? p.label : <span className="sr-only">Приоритет: {p.label}</span>}
    </span>
  );
}

export function TaskRow({ task, compact = false, highlight = false }) {
  const { toggleTask, deleteTask, updateTask } = useTasks();
  const { openEdit } = useTaskEditor();
  const { today } = useClock();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);

  const status = taskStatus(task, today);
  const due = relativeDue(task.due, today);

  const toggle = () => {
    const done = toggleTask(task.id);
    toast.show({
      type: done ? 'success' : 'info',
      title: done ? 'Задание выполнено' : 'Задание снова активно',
      text: task.title,
      action: { label: 'Отменить', onClick: () => updateTask(task.id, { done: !done }) },
    });
  };

  const remove = () => {
    setConfirm(false);
    deleteTask(task.id);
    toast.success('Задание удалено', { text: task.title });
  };

  return (
    <article className={`task is-${status} ${compact ? 'task--compact' : ''} ${highlight ? 'is-highlight' : ''}`} id={`task-${task.id}`}>
      <button
        type="button"
        className="task__check"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? `Отметить «${task.title}» невыполненным` : `Отметить «${task.title}» выполненным`}
        onClick={toggle}
      >
        <Check size={14} aria-hidden />
      </button>
      <div className="task__main">
        <button type="button" className="task__title" onClick={() => openEdit(task)} title="Открыть задание">
          {task.title}
        </button>
        <div className="task__meta">
          <SubjectTag subject={task.subject} color={subjectColor(task.subject)} />
          <span className={`task__due tone-${task.done ? 'neutral' : due.tone}`}>
            <CalendarDays size={12} aria-hidden />
            {due.label}
          </span>
          <PriorityMark priority={task.priority} withLabel={!compact} />
        </div>
        {!compact && task.description && <p className="task__desc">{task.description}</p>}
      </div>
      {!compact && (
        <div className="task__actions">
          <IconButton icon={Pencil} label="Редактировать" size={16} onClick={() => openEdit(task)} />
          <IconButton icon={Trash2} label="Удалить" size={16} className="is-danger" onClick={() => setConfirm(true)} />
        </div>
      )}
      <ConfirmDialog
        open={confirm}
        title="Удалить задание?"
        text={`«${task.title}» будет удалено без возможности восстановления.`}
        confirmLabel="Удалить"
        onConfirm={remove}
        onCancel={() => setConfirm(false)}
      />
    </article>
  );
}
