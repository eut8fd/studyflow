import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, Coffee, Info, Plus } from 'lucide-react';
import { useClock } from '../context/ClockContext.jsx';
import { useSchedule } from '../context/ScheduleContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useTaskEditor } from '../context/TaskEditorContext.jsx';
import { useTasks } from '../context/TasksContext.jsx';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { MONTHS, WEEKDAYS, WEEKDAYS_SHORT, formatDayMonth, isSameDay, isoWeekday, monthMatrix, pluralize, toISODate } from '../utils/date.js';
import { lessonColor } from '../utils/colors.js';
import { shortGroup } from '../utils/schedule.js';
import { sortTasks, taskStatus } from '../utils/tasks.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { LessonCard } from '../components/schedule/LessonCard.jsx';
import { LessonDetailsModal } from '../components/schedule/LessonDetailsModal.jsx';
import { TaskRow } from '../components/tasks/TaskRow.jsx';

export default function Calendar() {
  const schedule = useSchedule();
  const { now, today } = useClock();
  const { settings } = useSettings();
  const { tasks } = useTasks();
  const { openCreate } = useTaskEditor();
  const narrow = useMediaQuery('(max-width: 1099px)');
  const group = schedule.resolveGroup(settings.group);

  const [cursor, setCursor] = useState(() => ({ y: today.getFullYear(), m: today.getMonth() }));
  const [selected, setSelected] = useState(today);
  const [opened, setOpened] = useState(null);
  const panelRef = useRef(null);
  const userPicked = useRef(false);

  const days = useMemo(() => monthMatrix(cursor.y, cursor.m), [cursor]);

  // Сроки заданий по датам — один проход вместо поиска в каждой ячейке
  const byDate = useMemo(() => {
    const m = new Map();
    for (const t of tasks) {
      if (!m.has(t.due)) m.set(t.due, []);
      m.get(t.due).push(t);
    }
    return m;
  }, [tasks]);

  const shift = (delta) => {
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };
  const goToday = () => {
    setCursor({ y: today.getFullYear(), m: today.getMonth() });
    setSelected(today);
  };

  const pick = (date) => {
    userPicked.current = true;
    setSelected(date);
    if (date.getMonth() !== cursor.m) setCursor({ y: date.getFullYear(), m: date.getMonth() });
  };

  // На узком экране подробности дня — под сеткой: прокручиваем к ним
  useEffect(() => {
    if (narrow && userPicked.current) panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selected, narrow]);

  // Стрелки на сетке двигают выбранный день
  const onGridKey = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() + step);
    setSelected(next);
    if (next.getMonth() !== cursor.m || next.getFullYear() !== cursor.y) setCursor({ y: next.getFullYear(), m: next.getMonth() });
    requestAnimationFrame(() => document.getElementById(`cal-${toISODate(next)}`)?.focus());
  };

  const selLoc = schedule.locate(selected);
  const selLessons = schedule.lessonsOn(group, selected);
  const selTasks = sortTasks(byDate.get(toISODate(selected)) || [], 'due', today);
  const isWeekend = !schedule.workDays.includes(isoWeekday(selected));

  return (
    <>
      <PageHeader
        title="Календарь"
        subtitle={`Занятия группы ${shortGroup(group)} и сроки сдачи заданий`}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => openCreate({ due: toISODate(selected) })}>
            Задание на {formatDayMonth(selected)}
          </Button>
        }
      />

      <div className="cal-layout">
        <section className="card cal" aria-label="Календарь месяца">
          <header className="cal__head">
            <h2>
              {MONTHS[cursor.m]} <span>{cursor.y}</span>
            </h2>
            <div className="cal__nav">
              <IconButton icon={ChevronLeft} label="Предыдущий месяц" variant="outline" onClick={() => shift(-1)} />
              <Button size="sm" onClick={goToday}>Сегодня</Button>
              <IconButton icon={ChevronRight} label="Следующий месяц" variant="outline" onClick={() => shift(1)} />
            </div>
          </header>

          <div className="cal__weekdays" aria-hidden>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <span key={d} className={d > 5 ? 'is-weekend' : ''}>{WEEKDAYS_SHORT[d]}</span>
            ))}
          </div>

          <div className="cal__grid" role="group" aria-label={`${MONTHS[cursor.m]} ${cursor.y}. Стрелки переключают день`} onKeyDown={onGridKey}>
            {days.map((date) => {
              const iso = toISODate(date);
              const lessons = schedule.lessonsOn(group, date);
              const due = byDate.get(iso) || [];
              const open = due.filter((t) => !t.done);
              const overdue = open.some((t) => taskStatus(t, today) === 'overdue');
              const outside = date.getMonth() !== cursor.m;
              const isToday = isSameDay(date, today);
              const isSel = isSameDay(date, selected);
              const loc = isoWeekday(date) === 1 ? schedule.locate(date) : null;
              const label = [
                `${WEEKDAYS[isoWeekday(date)]}, ${formatDayMonth(date)}`,
                isToday && 'сегодня',
                lessons.length && pluralize(lessons.length, ['занятие', 'занятия', 'занятий']),
                due.length && `сроков сдачи: ${due.length}`,
              ]
                .filter(Boolean)
                .join(', ');
              const subjects = [...new Set(lessons.map((l) => lessonColor(l, settings.colorBy)))].slice(0, 6);
              return (
                <button
                  key={iso}
                  id={`cal-${iso}`}
                  type="button"
                  aria-pressed={isSel}
                  aria-current={isToday ? 'date' : undefined}
                  aria-label={label}
                  tabIndex={isSel ? 0 : -1}
                  className={['cal__cell', outside && 'is-outside', isToday && 'is-today', isSel && 'is-selected', isoWeekday(date) > 5 && 'is-weekend'].filter(Boolean).join(' ')}
                  onClick={() => pick(date)}
                >
                  <span className="cal__num">{date.getDate()}</span>
                  {loc?.inSemester && <span className="cal__week">{loc.week} нед.</span>}
                  {lessons.length > 0 && (
                    <span className="cal__lessons">
                      <span className="cal__dots" aria-hidden>
                        {subjects.map((c, i) => (
                          <i key={i} style={{ background: c }} />
                        ))}
                      </span>
                      <span className="cal__count">{pluralize(lessons.length, ['пара', 'пары', 'пар'])}</span>
                    </span>
                  )}
                  {due.length > 0 && (
                    <span className="cal__deadlines">
                      {due.slice(0, 2).map((t) => (
                        <span key={t.id} className={`cal__deadline is-${taskStatus(t, today)}`}>{t.title}</span>
                      ))}
                      {due.length > 2 && <span className="cal__more">+{due.length - 2}</span>}
                    </span>
                  )}
                  {due.length > 0 && <span className={`cal__flag ${overdue ? 'is-overdue' : open.length ? '' : 'is-done'}`} aria-hidden />}
                </button>
              );
            })}
          </div>

          <div className="cal__legend" aria-hidden>
            <span><i className="lg-lesson" /> Занятия</span>
            <span><i className="lg-deadline" /> Срок сдачи</span>
            <span><i className="lg-overdue" /> Просрочено</span>
            <span><i className="lg-done" /> Выполнено</span>
          </div>
        </section>

        <aside className="card cal-day" ref={panelRef} aria-label="Подробности дня" aria-live="polite">
          <header className="cal-day__head">
            <div>
              <p className="cal-day__weekday">{WEEKDAYS[isoWeekday(selected)]}</p>
              <h2>{formatDayMonth(selected)} {selected.getFullYear()}</h2>
            </div>
            <div className="cal-day__badges">
              {isSameDay(selected, today) && <Badge tone="accent">Сегодня</Badge>}
              {selLoc.inSemester && <Badge>Неделя {selLoc.week}</Badge>}
              {selLoc.inSemester && schedule.isPreliminary(selLoc.week) && !isWeekend && (
                <Badge tone="warning" icon={Info}>Предварительно</Badge>
              )}
            </div>
          </header>

          <h3 className="section-title">Занятия</h3>
          {selLessons.length ? (
            <div className="cal-day__lessons">
              {selLessons.map((l) => (
                <LessonCard
                  key={l.id}
                  lesson={l}
                  color={lessonColor(l, settings.colorBy)}
                  status={schedule.lessonStatus(l, selected, now)}
                  showTeacher={settings.showTeacher}
                  onOpen={(lesson) => setOpened({ lesson, date: selected })}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              icon={Coffee}
              title={isWeekend ? 'Выходной' : selLoc.inSemester ? 'Занятий нет' : 'Вне учебного семестра'}
              text={!selLoc.inSemester ? `Семестр: ${formatDayMonth(schedule.start)} – ${formatDayMonth(schedule.end)} ${schedule.end.getFullYear()}` : null}
            />
          )}

          <h3 className="section-title">Сроки сдачи</h3>
          {selTasks.length ? (
            <div className="task-list task-list--compact">
              {selTasks.map((t) => (
                <TaskRow key={t.id} task={t} compact />
              ))}
            </div>
          ) : (
            <EmptyState compact icon={ClipboardList} title="Заданий на этот день нет" />
          )}
          <Button block icon={Plus} onClick={() => openCreate({ due: toISODate(selected) })} className="cal-day__add">
            Добавить задание на этот день
          </Button>
        </aside>
      </div>

      {opened && <LessonDetailsModal schedule={schedule} group={group} lesson={opened.lesson} date={opened.date} onClose={() => setOpened(null)} />}
    </>
  );
}
