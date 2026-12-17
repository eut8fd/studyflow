import { useState } from 'react';
import { ArrowRight, CalendarCheck, CalendarDays, CalendarRange, CircleAlert, CircleCheck, ClipboardList, Coffee, GraduationCap, Info, ListTodo, Plus, TrendingUp, Users } from 'lucide-react';
import { useClock } from '../context/ClockContext.jsx';
import { useSchedule } from '../context/ScheduleContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useTaskEditor } from '../context/TaskEditorContext.jsx';
import { useTasks } from '../context/TasksContext.jsx';
import { routeHref } from '../hooks/useHashRoute.js';
import { addDays, formatFull, formatWithWeekday, greeting, pluralize } from '../utils/date.js';
import { lessonColor } from '../utils/colors.js';
import { shortGroup } from '../utils/schedule.js';
import { displayName } from '../utils/settings.js';
import { countByFilter, upcomingDeadlines } from '../utils/tasks.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { StatTile } from '../components/charts/StatTile.jsx';
import { NextLessonCard } from '../components/schedule/NextLessonCard.jsx';
import { LessonCard } from '../components/schedule/LessonCard.jsx';
import { LessonDetailsModal } from '../components/schedule/LessonDetailsModal.jsx';
import { TaskRow } from '../components/tasks/TaskRow.jsx';
import { LearningCard } from '../components/learning/LearningCard.jsx';

// Ближайший учебный день после сегодняшнего — для подсказки в выходной
function nextStudyDay(schedule, group, today) {
  for (let i = 1; i <= 21; i++) {
    const d = addDays(today, i);
    const list = schedule.lessonsOn(group, d);
    if (list.length) return { date: d, count: list.length };
  }
  return null;
}

export default function Dashboard() {
  const schedule = useSchedule();
  const { now, today } = useClock();
  const { settings } = useSettings();
  const { tasks } = useTasks();
  const { openCreate } = useTaskEditor();
  const [opened, setOpened] = useState(null);

  const group = schedule.resolveGroup(settings.group);
  const loc = schedule.locate(today);
  const week = schedule.currentWeek(today);
  const todayLessons = schedule.lessonsOn(group, today);
  const next = schedule.nextLesson(group, now);
  const progress = loc.inSemester ? schedule.weekProgress(group, week, now) : null;
  const counts = countByFilter(tasks, today);
  const pending = counts.active + counts.overdue;
  const deadlines = upcomingDeadlines(tasks, today, 5);
  const upcomingDay = todayLessons.length ? null : nextStudyDay(schedule, group, today);
  const leftToday = todayLessons.filter((l) => schedule.lessonStatus(l, today, now) !== 'past').length;

  let weekLabel = `Неделя ${week} из ${schedule.totalWeeks}`;
  if (loc.before) weekLabel = 'Семестр ещё не начался';
  if (loc.after) weekLabel = 'Семестр завершён';

  return (
    <>
      <section className="hero">
        <div className="hero__text">
          <p className="hero__date">{formatFull(today)}</p>
          <h1>
            {greeting(now)}, {displayName(settings)}
          </h1>
          <div className="hero__chips">
            <span className="info-chip">
              <GraduationCap size={14} aria-hidden />
              {schedule.meta.college}
            </span>
            <span className="info-chip">
              <Users size={14} aria-hidden />
              Группа {shortGroup(group)}
            </span>
            <span className="info-chip">
              <CalendarRange size={14} aria-hidden />
              {weekLabel}
              {loc.inSemester && ` · ${week % 2 ? 'нечётная' : 'чётная'}`}
            </span>
            {loc.inSemester && schedule.isPreliminary(week) && (
              <Badge tone="warning" icon={Info}>
                Предварительное расписание
              </Badge>
            )}
          </div>
        </div>
        <div className="hero__actions">
          <Button variant="secondary" icon={CalendarRange} onClick={() => (window.location.hash = routeHref('schedule', { week: 'current' }))}>
            Расписание недели
          </Button>
          <Button variant="primary" icon={Plus} onClick={() => openCreate()}>
            Новое задание
          </Button>
        </div>
      </section>

      {counts.overdue > 0 && (
        <a className="alert alert--danger" href={routeHref('homework', { filter: 'overdue' })}>
          <CircleAlert size={18} aria-hidden />
          <span>
            {counts.overdue === 1 ? 'Есть просроченное задание' : `Просроченных заданий: ${counts.overdue}`} — срок сдачи уже прошёл
          </span>
          <ArrowRight size={16} aria-hidden className="alert__arrow" />
        </a>
      )}

      <div className="dash-grid">
        <NextLessonCard
          next={next}
          dayLessons={next ? schedule.lessonsOn(group, next.date) : []}
          today={today}
          colorBy={settings.colorBy}
          onOpen={(lesson, date) => setOpened({ lesson, date })}
        />
        <StatTile
          icon={CalendarDays}
          label="Занятий сегодня"
          value={todayLessons.length}
          note={
            todayLessons.length
              ? leftToday
                ? `осталось ${leftToday} · с ${todayLessons[0].start} до ${todayLessons[todayLessons.length - 1].end}`
                : 'все занятия на сегодня прошли'
              : 'сегодня свободный день'
          }
        />
        <StatTile
          icon={ListTodo}
          label="Невыполненные задания"
          value={pending}
          note={counts.overdue ? `из них просрочено: ${counts.overdue}` : pending ? 'просроченных нет' : 'всё сделано'}
          tone={counts.overdue ? 'danger' : undefined}
          href={routeHref('homework', { filter: 'active' })}
        />
        <StatTile
          icon={CircleCheck}
          label="Выполненные задания"
          value={counts.done}
          note={counts.all ? `${Math.round((counts.done / counts.all) * 100)}% от всех заданий` : 'заданий пока нет'}
          href={routeHref('homework', { filter: 'done' })}
        />
        <StatTile icon={TrendingUp} label="Прогресс учебной недели" value={progress ? `${progress.percent}%` : '—'} note={progress ? `прошло ${progress.done} из ${pluralize(progress.total, ['занятия', 'занятий', 'занятий'])}` : 'вне учебного семестра'}>
          {progress && <ProgressBar value={progress.done} max={progress.total || 1} label="Прогресс учебной недели" />}
        </StatTile>
      </div>

      <div className="dash-cols">
        <Card
          title="Сегодняшнее расписание"
          icon={CalendarCheck}
          subtitle={todayLessons.length ? pluralize(todayLessons.length, ['занятие', 'занятия', 'занятий']) : null}
          action={
            <a className="link" href={routeHref('schedule', { week: 'current' })}>
              Вся неделя <ArrowRight size={14} aria-hidden />
            </a>
          }
        >
          {todayLessons.length ? (
            <div className="today-list">
              {todayLessons.map((l) => (
                <LessonCard
                  key={l.id}
                  lesson={l}
                  color={lessonColor(l, settings.colorBy)}
                  status={schedule.lessonStatus(l, today, now)}
                  showTeacher={settings.showTeacher}
                  onOpen={(lesson) => setOpened({ lesson, date: today })}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              icon={Coffee}
              title={loc.inSemester && schedule.workDays.includes(loc.day) ? 'Сегодня занятий нет' : 'Сегодня выходной'}
              text={upcomingDay ? `Ближайшие занятия — ${formatWithWeekday(upcomingDay.date)}, ${pluralize(upcomingDay.count, ['пара', 'пары', 'пар'])}` : 'Ближайших занятий в расписании нет'}
            />
          )}
        </Card>

        <Card
          title="Ближайшие дедлайны"
          icon={ClipboardList}
          subtitle={pending ? `невыполненных: ${pending}` : null}
          action={
            <a className="link" href={routeHref('homework')}>
              Все задания <ArrowRight size={14} aria-hidden />
            </a>
          }
        >
          {deadlines.length ? (
            <div className="task-list task-list--compact">
              {deadlines.map((t) => (
                <TaskRow key={t.id} task={t} compact />
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              icon={ClipboardList}
              title={tasks.length ? 'Все задания выполнены' : 'Заданий пока нет'}
              text={tasks.length ? 'Новых сроков нет — можно выдохнуть.' : 'Добавьте домашнее задание, и здесь появятся сроки сдачи.'}
              action={
                <Button size="sm" variant="primary" icon={Plus} onClick={() => openCreate()}>
                  Добавить задание
                </Button>
              }
            />
          )}
        </Card>
      </div>

      <LearningCard />

      {opened && <LessonDetailsModal schedule={schedule} group={group} lesson={opened.lesson} date={opened.date} onClose={() => setOpened(null)} />}
    </>
  );
}
