import { CalendarDays, Clock, MapPin, Plus, Tag, User, Users } from 'lucide-react';
import { useClock } from '../../context/ClockContext.jsx';
import { useTaskEditor } from '../../context/TaskEditorContext.jsx';
import { useTasks } from '../../context/TasksContext.jsx';
import { addDays, formatFull, toISODate } from '../../utils/date.js';
import { roomLabel, shortGroup } from '../../utils/schedule.js';
import { subjectColor } from '../../utils/colors.js';
import { sortTasks } from '../../utils/tasks.js';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';
import { TaskRow } from '../tasks/TaskRow.jsx';

// Следующая пара по тому же предмету после этой даты — разумный срок для задания
function nextSameSubject(schedule, group, subject, date) {
  for (let i = 1; i <= 28; i++) {
    const d = addDays(date, i);
    if (schedule.lessonsOn(group, d).some((l) => l.subject === subject)) return d;
  }
  return null;
}

export function LessonDetailsModal({ schedule, group, lesson, date, onClose }) {
  const { tasks } = useTasks();
  const { today } = useClock();
  const { openCreate } = useTaskEditor();
  const open = !!lesson;
  if (!open) return null;

  const { week } = schedule.locate(date);
  const related = sortTasks(tasks.filter((t) => t.subject === lesson.subject && !t.done), 'due', today);
  const due = nextSameSubject(schedule, group, lesson.subject, date);

  const rows = [
    { icon: CalendarDays, label: 'Дата', value: `${formatFull(date)} · неделя ${week}` },
    { icon: Clock, label: 'Время', value: `${lesson.start}–${lesson.end} · ${lesson.pair} пара` },
    { icon: Tag, label: 'Формат', value: lesson.type },
    lesson.room && { icon: MapPin, label: 'Аудитория', value: roomLabel(lesson.room) },
    lesson.teacher && { icon: User, label: 'Преподаватель', value: lesson.teacher },
    lesson.with.length > 0 && { icon: Users, label: 'Вместе с группами', value: lesson.with.map(shortGroup).join(', ') },
  ].filter(Boolean);

  return (
    <Modal
      open
      onClose={onClose}
      title={lesson.subject}
      description={`Группа ${shortGroup(group)}`}
      size="md"
      className="lesson-modal"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Закрыть</Button>
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => {
              onClose();
              openCreate({ subject: lesson.subject, due: due ? toISODate(due) : toISODate(addDays(date, 7)) });
            }}
          >
            Задание по предмету
          </Button>
        </>
      }
    >
      <div className="lesson-modal__stripe" style={{ background: subjectColor(lesson.subject) }} aria-hidden />
      {schedule.isPreliminary(week) && <p className="note note--info">Неделя {week} в источнике отмечена как предварительная — время и аудитория могут измениться.</p>}
      <dl className="details">
        {rows.map((r) => {
          const Icon = r.icon;
          return (
            <div key={r.label} className="details__row">
              <dt>
                <Icon size={15} aria-hidden />
                {r.label}
              </dt>
              <dd>{r.value}</dd>
            </div>
          );
        })}
      </dl>
      <h3 className="section-title">Активные задания по предмету</h3>
      {related.length ? (
        <div className="task-list task-list--compact">
          {related.slice(0, 4).map((t) => (
            <TaskRow key={t.id} task={t} compact />
          ))}
        </div>
      ) : (
        <p className="muted">Заданий по этому предмету нет.</p>
      )}
    </Modal>
  );
}
