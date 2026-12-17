import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useClock } from '../../context/ClockContext.jsx';
import { useScheduleState } from '../../context/ScheduleContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTasks } from '../../context/TasksContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { addDays, formatWithWeekday, toISODate } from '../../utils/date.js';
import { LIMITS, OTHER_SUBJECT, PRIORITIES, validateTask } from '../../utils/tasks.js';
import { subjectColor } from '../../utils/colors.js';
import { Button } from '../ui/Button.jsx';
import { Field, Select } from '../ui/Field.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Segmented } from '../ui/Segmented.jsx';
import { Switch } from '../ui/Switch.jsx';

// Ближайший день после сегодняшнего, когда у группы есть пара по предмету:
// «сдать к следующему занятию» — самый частый срок у домашнего задания
function nextLessonDate(schedule, group, subject, today) {
  if (!schedule || !subject) return null;
  for (let i = 1; i <= 28; i++) {
    const d = addDays(today, i);
    if (schedule.lessonsOn(group, d).some((l) => l.subject === subject)) return d;
  }
  return null;
}

export function TaskFormModal({ mode, task, defaults = {}, onClose }) {
  const { today } = useClock();
  const { schedule } = useScheduleState();
  const { settings } = useSettings();
  const { addTask, updateTask } = useTasks();
  const toast = useToast();
  const group = schedule ? schedule.resolveGroup(settings.group) : settings.group;

  const [draft, setDraft] = useState(() =>
    task
      ? { title: task.title, subject: task.subject, description: task.description, due: task.due, priority: task.priority, done: task.done }
      : { title: '', subject: defaults.subject || '', description: '', due: defaults.due || '', priority: 'medium', done: false },
  );
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState(false);

  const subjects = useMemo(() => {
    const list = schedule ? schedule.subjects(group) : [];
    const extra = [draft.subject, task?.subject].filter((s) => s && !list.includes(s) && s !== OTHER_SUBJECT);
    return [...list, ...new Set(extra), OTHER_SUBJECT];
  }, [schedule, group, draft.subject, task]);

  const set = (patch) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    // После первой попытки сохранения ошибки обновляются по ходу ввода
    if (touched) setErrors(validateTask(next));
  };

  const nextLesson = nextLessonDate(schedule, group, draft.subject, today);
  const quickDates = [
    { label: 'Сегодня', date: today },
    { label: 'Завтра', date: addDays(today, 1) },
    { label: 'Через неделю', date: addDays(today, 7) },
  ];
  if (nextLesson) quickDates.push({ label: `К паре · ${formatWithWeekday(nextLesson)}`, date: nextLesson, icon: CalendarClock });

  const submit = (e) => {
    e.preventDefault();
    const errs = validateTask(draft);
    setTouched(true);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = ['title', 'subject', 'due', 'description'].find((k) => errs[k]);
      document.getElementById(`task-${first}`)?.focus();
      return;
    }
    const clean = { ...draft, title: draft.title.trim(), description: draft.description.trim() };
    if (mode === 'edit') {
      updateTask(task.id, clean);
      toast.success('Изменения сохранены', { text: clean.title });
    } else {
      addTask(clean);
      toast.success('Задание добавлено', { text: `${clean.title} · ${clean.subject}` });
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'edit' ? 'Редактирование задания' : 'Новое задание'}
      description={mode === 'edit' ? null : 'Задание сохранится в этом браузере'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button variant="primary" type="submit" form="task-form">
            {mode === 'edit' ? 'Сохранить' : 'Добавить задание'}
          </Button>
        </>
      }
    >
      <form id="task-form" className="form" onSubmit={submit} noValidate>
        <Field label="Название" htmlFor="task-title" error={errors.title} required>
          <input
            id="task-title"
            className="input"
            value={draft.title}
            maxLength={LIMITS.title}
            placeholder="Например: Решить задачи 1–10"
            onChange={(e) => set({ title: e.target.value })}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
            autoComplete="off"
          />
        </Field>

        <Field label="Предмет" htmlFor="task-subject" error={errors.subject} required>
          <div className={`input-with-dot ${draft.subject ? 'has-dot' : ''}`}>
            {draft.subject && <i style={{ background: subjectColor(draft.subject) }} aria-hidden />}
            <Select id="task-subject" value={draft.subject} onChange={(e) => set({ subject: e.target.value })} aria-invalid={!!errors.subject}>
              <option value="" disabled>Выберите предмет</option>
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
        </Field>

        <Field label="Описание" htmlFor="task-description" error={errors.description} hint="Необязательно: страницы, номера задач, ссылки">
          <textarea
            id="task-description"
            className="input textarea"
            rows={3}
            maxLength={LIMITS.description}
            value={draft.description}
            placeholder="Что именно нужно сделать"
            onChange={(e) => set({ description: e.target.value })}
          />
        </Field>

        <Field label="Дата сдачи" htmlFor="task-due" error={errors.due} required>
          <input
            id="task-due"
            type="date"
            className="input"
            value={draft.due}
            onChange={(e) => set({ due: e.target.value })}
            aria-invalid={!!errors.due}
          />
          <div className="chips-row" aria-label="Быстрый выбор даты">
            {quickDates.map((q) => {
              const iso = toISODate(q.date);
              const Icon = q.icon;
              return (
                <button key={q.label} type="button" className={`chip ${draft.due === iso ? 'is-on' : ''}`} onClick={() => set({ due: iso })}>
                  {Icon && <Icon size={13} aria-hidden />}
                  {q.label}
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="Приоритет">
          <Segmented
            label="Приоритет"
            value={draft.priority}
            onChange={(priority) => set({ priority })}
            options={PRIORITIES.map((p) => ({ value: p.id, label: p.label }))}
            className={`segmented--priority is-${draft.priority}`}
          />
        </Field>

        {mode === 'edit' && (
          <Switch checked={draft.done} onChange={(done) => set({ done })} label="Выполнено" description="Выполненные задания учитываются в статистике" />
        )}
      </form>
    </Modal>
  );
}
