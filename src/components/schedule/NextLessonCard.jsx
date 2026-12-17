import { CalendarOff, Clock, MapPin, User } from 'lucide-react';
import { diffDays, formatDuration, formatWithWeekday, pluralize } from '../../utils/date.js';
import { lessonColor } from '../../utils/colors.js';
import { roomLabel } from '../../utils/schedule.js';

function whenLabel(next, today) {
  if (next.status === 'now') return `идёт · осталось ${formatDuration(next.minutesLeft)}`;
  const d = diffDays(next.date, today);
  if (d === 0) return `сегодня через ${formatDuration(next.minutesUntil)}`;
  if (d === 1) return `завтра в ${next.lesson.start}`;
  return `${formatWithWeekday(next.date)} в ${next.lesson.start}`;
}

// Карточка ближайшего занятия. Ниже — что будет после него в тот же день:
// по одной карточке видно, сколько ещё пар и где они.
export function NextLessonCard({ next, dayLessons = [], today, colorBy, onOpen }) {
  if (!next) {
    return (
      <div className="next next--empty">
        <span className="next__label">Следующее занятие</span>
        <div className="next__none">
          <CalendarOff size={20} aria-hidden />
          <span>Ближайших занятий в расписании нет</span>
        </div>
      </div>
    );
  }
  const l = next.lesson;
  const live = next.status === 'now';
  const after = dayLessons.filter((x) => x.pair > l.pair);
  const isToday = diffDays(next.date, today) === 0;

  return (
    <button type="button" className={`next ${live ? 'is-live' : ''}`} style={{ '--c': lessonColor(l, colorBy) }} onClick={() => onOpen(l, next.date)}>
      <div className="next__top">
        <span className="next__label">{live ? 'Сейчас идёт' : 'Следующее занятие'}</span>
        <span className="next__when">
          {live && <span className="pulse" aria-hidden />}
          {whenLabel(next, today)}
        </span>
      </div>
      <div className="next__name">{l.subject}</div>
      <div className="next__meta">
        <span>
          <Clock size={14} aria-hidden />
          {l.start}–{l.end} · {l.pair} пара
        </span>
        {l.room && (
          <span>
            <MapPin size={14} aria-hidden />
            {roomLabel(l.room)}
          </span>
        )}
        {l.teacher && (
          <span>
            <User size={14} aria-hidden />
            {l.teacher}
          </span>
        )}
        <span className="next__type">{l.type}</span>
      </div>
      {live && (
        <div className="next__progress" aria-hidden>
          <div style={{ width: `${Math.round(next.progress * 100)}%` }} />
        </div>
      )}
      <div className="next__after">
        <span className="next__after-title">
          {after.length
            ? `Дальше ${isToday ? 'сегодня' : 'в этот день'} · ${pluralize(after.length, ['пара', 'пары', 'пар'])}`
            : isToday
              ? 'Это последнее занятие сегодня'
              : 'Других занятий в этот день нет'}
        </span>
        {after.slice(0, 3).map((x) => (
          <span key={x.id} className="next__after-item" style={{ '--c': lessonColor(x, colorBy) }}>
            <b>{x.start}</b>
            <span className="next__after-name">{x.subject}</span>
            {x.room && <span className="next__after-room">{roomLabel(x.room)}</span>}
          </span>
        ))}
        {after.length > 3 && <span className="next__after-more">и ещё {pluralize(after.length - 3, ['пара', 'пары', 'пар'])}</span>}
      </div>
    </button>
  );
}
