import { WEEKDAYS, WEEKDAYS_SHORT, formatShort, isSameDay, pluralize } from '../../utils/date.js';
import { lessonColor } from '../../utils/colors.js';
import { LessonCard } from './LessonCard.jsx';

// Сетка недели: строки — пары, столбцы — дни. Показываются только пары,
// которые в этой неделе есть хотя бы в один день, — без пустых полос.
export function WeekGrid({ schedule, week, lessons, now, today, colorBy, showTeacher, onOpen }) {
  const days = schedule.workDays;
  const pairs = [...new Set(lessons.map((l) => l.pair))].sort((a, b) => a - b);
  const slot = Object.fromEntries(schedule.slots.map((s) => [s.pair, s]));
  const at = new Map(lessons.map((l) => [`${l.day}:${l.pair}`, l]));

  return (
    <div className="wgrid" role="table" aria-label={`Расписание недели ${week}`} style={{ '--days': days.length }}>
      <div className="wgrid__row wgrid__row--head" role="row">
        <div className="wgrid__corner" role="columnheader">
          <span className="sr-only">Пара</span>
        </div>
        {days.map((d) => {
          const date = schedule.dateOf(week, d);
          const isToday = isSameDay(date, today);
          const count = lessons.filter((l) => l.day === d).length;
          return (
            <div key={d} className={`wgrid__day ${isToday ? 'is-today' : ''}`} role="columnheader" aria-label={`${WEEKDAYS[d]}, ${formatShort(date)}${isToday ? ', сегодня' : ''}`}>
              <span className="wgrid__dname">{WEEKDAYS_SHORT[d]}</span>
              <span className="wgrid__date">{date.getDate()}</span>
              <span className="wgrid__count">{count ? pluralize(count, ['пара', 'пары', 'пар']) : 'нет пар'}</span>
            </div>
          );
        })}
      </div>
      {pairs.map((p) => (
        <div key={p} className="wgrid__row" role="row">
          <div className="wgrid__slot" role="rowheader">
            <b>{p}</b>
            <span>{slot[p]?.start}</span>
            <span>{slot[p]?.end}</span>
          </div>
          {days.map((d) => {
            const l = at.get(`${d}:${p}`);
            const date = schedule.dateOf(week, d);
            return (
              <div key={d} className={`wgrid__cell ${isSameDay(date, today) ? 'is-today' : ''}`} role="cell">
                {l && (
                  <LessonCard
                    lesson={l}
                    compact
                    color={lessonColor(l, colorBy)}
                    status={schedule.lessonStatus(l, date, now)}
                    showTeacher={showTeacher}
                    onOpen={(lesson) => onOpen(lesson, date)}
                  />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
