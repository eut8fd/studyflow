import { MapPin, User, Users } from 'lucide-react';
import { SUBJECT_SHORT } from '../../data/scheduleConfig.js';
import { roomLabel, shortGroup } from '../../utils/schedule.js';

const STATUS_LABEL = { now: 'Идёт', past: 'Прошло' };

// Карточка занятия. compact — для ячейки сетки недели: короче название,
// без преподавателя и потока (они есть в подробностях по нажатию).
export function LessonCard({ lesson, color, status, compact = false, showTeacher = true, onOpen }) {
  const name = compact ? SUBJECT_SHORT[lesson.subject] || lesson.subject : lesson.subject;
  const label = `${lesson.subject}, ${lesson.start}–${lesson.end}, ${lesson.type}${lesson.room ? `, ${roomLabel(lesson.room)}` : ''}${lesson.teacher ? `, ${lesson.teacher}` : ''}`;
  return (
    <button
      type="button"
      className={`lesson ${compact ? 'lesson--compact' : ''} ${status ? `is-${status}` : ''}`}
      style={{ '--c': color }}
      onClick={() => onOpen?.(lesson)}
      aria-label={`${label}. Подробнее`}
      title={compact ? lesson.subject : undefined}
    >
      {!compact && (
        <div className="lesson__time">
          <b>{lesson.start}</b>
          <span>{lesson.end}</span>
        </div>
      )}
      <div className="lesson__body">
        <div className="lesson__top">
          {compact ? (
            <span className="lesson__clock">{lesson.start}–{lesson.end}</span>
          ) : (
            <span className="lesson__pair">{lesson.pair} пара</span>
          )}
          <span className="lesson__type">{lesson.type}</span>
          {status === 'now' && <span className="lesson__live">{STATUS_LABEL.now}</span>}
        </div>
        <div className="lesson__name">{name}</div>
        <div className="lesson__meta">
          {lesson.room && (
            <span>
              <MapPin size={12} aria-hidden />
              {roomLabel(lesson.room)}
            </span>
          )}
          {showTeacher && lesson.teacher && !compact && (
            <span>
              <User size={12} aria-hidden />
              {lesson.teacher}
            </span>
          )}
        </div>
        {!compact && lesson.with.length > 0 && (
          <div className="lesson__with">
            <Users size={12} aria-hidden />
            Поток: {lesson.with.map(shortGroup).join(', ')}
          </div>
        )}
      </div>
    </button>
  );
}
