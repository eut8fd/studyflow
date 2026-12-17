import { Bot, BookOpen, CalendarPlus, Check, CircleCheck, ClipboardCheck, Lightbulb } from 'lucide-react';
import { useClock } from '../../context/ClockContext.jsx';
import { useLearning } from '../../context/LearningContext.jsx';
import { useTasks } from '../../context/TasksContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { routeHref } from '../../hooks/useHashRoute.js';
import { assignmentKey } from '../../utils/content.js';
import { relativeDue } from '../../utils/date.js';
import { assignmentState } from '../../utils/learning.js';
import { plainText } from '../../utils/markdown.js';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { Markdown } from './Markdown.jsx';

// Задание преподавателя: условие, срок, подсказки по одной и отметка
// «сделано». Срок можно перенести в «Домашние задания» — там напоминания.
export function AssignmentCard({ course, assignment: a, lesson, onAskAi }) {
  const { today } = useClock();
  const { progress, openHint, setAssignmentDone, linkTask } = useLearning();
  const { tasks, addTask, updateTask } = useTasks();
  const toast = useToast();

  const state = assignmentState(progress, course.id, a.id);
  const done = !!state?.done;
  const opened = Math.min(progress.hints[assignmentKey(course.id, a.id)] || 0, a.hints.length);
  const task = state?.taskId ? tasks.find((t) => t.id === state.taskId) : null;
  const due = a.due ? relativeDue(a.due, today) : null;

  const toggleDone = () => {
    setAssignmentDone(course.id, a.id, !done);
    if (task && task.done === done) updateTask(task.id, { done: !done });
    if (!done) toast.success('Задание отмечено выполненным', { text: a.title });
  };

  const addToHomework = () => {
    const created = addTask({
      title: a.title,
      subject: course.subject,
      description: [`Курс «${course.title}».`, plainText(a.description, 900)].filter(Boolean).join(' '),
      due: a.due,
      priority: 'medium',
      done,
    });
    if (created) {
      linkTask(course.id, a.id, created.id);
      toast.success('Добавлено в домашние задания', { text: 'Срок появится в календаре и напоминаниях' });
    }
  };

  return (
    <article className={`assignment ${done ? 'is-done' : ''}`} id={`assignment-${a.id}`}>
      <header className="assignment__head">
        <div>
          <h3 className="assignment__title">{a.title}</h3>
          <div className="assignment__meta">
            {due ? (
              <Badge tone={done ? 'success' : due.tone === 'danger' ? 'danger' : due.tone === 'warning' ? 'warning' : 'neutral'}>
                {done ? 'Сделано' : `Срок: ${due.label.toLowerCase()}`}
              </Badge>
            ) : (
              <Badge tone={done ? 'success' : 'neutral'}>{done ? 'Сделано' : 'Без срока'}</Badge>
            )}
            {lesson && (
              <a className="link" href={routeHref('lesson', { course: course.id, id: lesson.id })}>
                <BookOpen size={13} aria-hidden />
                {lesson.title}
              </a>
            )}
          </div>
        </div>
        <Button size="sm" variant={done ? 'secondary' : 'primary'} icon={done ? CircleCheck : Check} onClick={toggleDone} aria-pressed={done}>
          {done ? 'Выполнено' : 'Отметить выполненным'}
        </Button>
      </header>

      {a.description && <Markdown text={a.description} className="assignment__text" />}

      {a.hints.length > 0 && (
        <div className="hints">
          {a.hints.slice(0, opened).map((h, i) => (
            <div key={i} className="hint">
              <Lightbulb size={16} aria-hidden />
              <div>
                <p className="hint__label">Подсказка {i + 1}</p>
                <Markdown text={h} />
              </div>
            </div>
          ))}
          {opened < a.hints.length && (
            <button type="button" className="hint-more" onClick={() => openHint(course.id, a.id)}>
              <Lightbulb size={15} aria-hidden />
              {opened ? 'Следующая подсказка' : 'Показать подсказку'}
              <span className="muted">
                {opened + 1} из {a.hints.length}
              </span>
            </button>
          )}
        </div>
      )}

      <footer className="assignment__foot">
        {a.due &&
          (task ? (
            <a className="link" href={routeHref('homework', { task: task.id })}>
              <ClipboardCheck size={14} aria-hidden />
              В домашних заданиях
            </a>
          ) : (
            <Button size="sm" variant="ghost" icon={CalendarPlus} onClick={addToHomework}>
              В мои задания
            </Button>
          ))}
        {onAskAi && (
          <Button size="sm" variant="ghost" icon={Bot} onClick={onAskAi}>
            Помощь ИИ
          </Button>
        )}
      </footer>
    </article>
  );
}
