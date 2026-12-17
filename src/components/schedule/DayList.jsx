import { Coffee } from 'lucide-react';
import { WEEKDAYS, WEEKDAYS_SHORT, formatDayMonth, isSameDay, pluralize } from '../../utils/date.js';
import { lessonColor } from '../../utils/colors.js';
import { LessonCard } from './LessonCard.jsx';

// Список по дням: основной вид на телефоне и подробный — на компьютере
export function DayList({ schedule, week, lessons, now, today, colorBy, showTeacher, onOpen }) {
  return (
    <div className="daylist">
      {schedule.workDays.map((d) => {
        const date = schedule.dateOf(week, d);
        const list = lessons.filter((l) => l.day === d);
        const isToday = isSameDay(date, today);
        return (
          <section key={d} className={`day ${isToday ? 'is-today' : ''}`} aria-label={`${WEEKDAYS[d]}, ${formatDayMonth(date)}`} id={`day-${d}`}>
            <header className="day__head">
              <h3>
                {WEEKDAYS[d]}
                <span className="day__date">{formatDayMonth(date)}</span>
                {isToday && <span className="day__today">Сегодня</span>}
              </h3>
              <span className="day__count">{list.length ? pluralize(list.length, ['занятие', 'занятия', 'занятий']) : ''}</span>
            </header>
            {list.length ? (
              <div className="day__lessons">
                {list.map((l) => (
                  <LessonCard
                    key={l.id}
                    lesson={l}
                    color={lessonColor(l, colorBy)}
                    status={schedule.lessonStatus(l, date, now)}
                    showTeacher={showTeacher}
                    onOpen={(lesson) => onOpen(lesson, date)}
                  />
                ))}
              </div>
            ) : (
              <div className="day__empty">
                <Coffee size={16} aria-hidden />
                Занятий нет
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

// Строка дней над списком на телефоне: неделя длинная, а нужен обычно один день
export function DayJump({ schedule, week, lessons, today }) {
  return (
    <nav className="dayjump" aria-label="Перейти к дню">
      {schedule.workDays.map((d) => {
        const date = schedule.dateOf(week, d);
        const count = lessons.filter((l) => l.day === d).length;
        return (
          <button
            key={d}
            type="button"
            className={`dayjump__item ${isSameDay(date, today) ? 'is-today' : ''}`}
            onClick={() => document.getElementById(`day-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            aria-label={`${WEEKDAYS[d]}, ${formatDayMonth(date)}: ${count ? pluralize(count, ['занятие', 'занятия', 'занятий']) : 'занятий нет'}`}
          >
            <span>{WEEKDAYS_SHORT[d]}</span>
            <b>{date.getDate()}</b>
            <i className={count ? '' : 'is-empty'}>{count || '–'}</i>
          </button>
        );
      })}
    </nav>
  );
}
