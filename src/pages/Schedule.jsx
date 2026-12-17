import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarRange, Info, LayoutGrid, List, Star } from 'lucide-react';
import { useClock } from '../context/ClockContext.jsx';
import { useSchedule } from '../context/ScheduleContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { routeHref } from '../hooks/useHashRoute.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { formatDayMonth, parseISODate, pluralize } from '../utils/date.js';
import { TYPE_COLORS } from '../utils/colors.js';
import { shortGroup } from '../utils/schedule.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { DayJump, DayList } from '../components/schedule/DayList.jsx';
import { GroupPicker } from '../components/schedule/GroupPicker.jsx';
import { LessonDetailsModal } from '../components/schedule/LessonDetailsModal.jsx';
import { WeekGrid } from '../components/schedule/WeekGrid.jsx';
import { WeekNavigator } from '../components/schedule/WeekNavigator.jsx';

function initialWeek(params, schedule, today) {
  const n = Number(params.week);
  if (Number.isInteger(n) && n >= 1 && n <= schedule.totalWeeks) return n;
  return schedule.currentWeek(today);
}

export default function Schedule({ params = {} }) {
  const schedule = useSchedule();
  const { now, today } = useClock();
  const { settings, update } = useSettings();
  const toast = useToast();
  const narrow = useMediaQuery('(max-width: 899px)');

  const myGroup = schedule.resolveGroup(settings.group);
  const [group, setGroup] = useState(() => (params.group && schedule.groups.includes(params.group) ? params.group : myGroup));
  const [week, setWeek] = useState(() => initialWeek(params, schedule, today));
  const [hiddenTypes, setHiddenTypes] = useState(() => new Set());
  const [opened, setOpened] = useState(null);
  const currentWeek = schedule.currentWeek(today);

  // Переход по ссылке «#/schedule?week=…» при уже открытом разделе
  useEffect(() => {
    if (params.week) setWeek(initialWeek(params, schedule, today));
    if (params.group && schedule.groups.includes(params.group)) setGroup(params.group);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // Неделя и группа — в адресе: ссылку можно отправить, перезагрузка их не сбрасывает
  useEffect(() => {
    const next = routeHref('schedule', group === myGroup ? { week } : { week, group });
    if (window.location.hash !== next) window.history.replaceState(null, '', next);
  }, [week, group, myGroup]);

  // Смена своей группы (в настройках или кнопкой ниже) — показываем её.
  // Сравнение с прошлым значением: при открытии группа из ссылки важнее.
  const prevMyGroup = useRef(myGroup);
  useEffect(() => {
    if (prevMyGroup.current !== myGroup) setGroup(myGroup);
    prevMyGroup.current = myGroup;
  }, [myGroup]);

  const all = schedule.weekLessons(group, week);
  const lessons = useMemo(() => all.filter((l) => !hiddenTypes.has(l.type)), [all, hiddenTypes]);
  const typeCounts = useMemo(() => {
    const m = new Map();
    for (const l of all) m.set(l.type, (m.get(l.type) || 0) + 1);
    return schedule.types.filter((t) => m.has(t)).map((t) => ({ type: t, count: m.get(t) }));
  }, [all, schedule.types]);
  const groupCounts = Object.fromEntries(schedule.groups.map((g) => [g, schedule.weekLessons(g, week).length]));

  const range = schedule.weekRange(week);
  const preliminary = schedule.isPreliminary(week);
  const view = narrow ? 'list' : settings.scheduleView;
  const p = schedule.meta.preliminary;

  const goWeek = (w) => setWeek(Math.min(schedule.totalWeeks, Math.max(1, w)));
  const toggleType = (t) =>
    setHiddenTypes((s) => {
      const n = new Set(s);
      if (n.has(t)) n.delete(t);
      else n.add(t);
      return n;
    });

  const viewProps = {
    schedule,
    week,
    lessons,
    now,
    today,
    colorBy: settings.colorBy,
    showTeacher: settings.showTeacher,
    onOpen: (lesson, date) => setOpened({ lesson, date }),
  };

  return (
    <>
      <PageHeader
        title="Расписание"
        subtitle={`${schedule.meta.college} · ${schedule.meta.course} курс · ${schedule.meta.semester} семестр`}
        actions={
          !narrow && (
            <Segmented
              label="Вид расписания"
              value={settings.scheduleView}
              onChange={(v) => update({ scheduleView: v })}
              options={[
                { value: 'grid', label: 'Сетка', icon: LayoutGrid },
                { value: 'list', label: 'По дням', icon: List },
              ]}
            />
          )
        }
      />

      <section className="card schedule-controls" aria-label="Группа и неделя">
        <GroupPicker groups={schedule.groups} value={group} myGroup={myGroup} counts={groupCounts} onChange={setGroup} />
        {group !== myGroup && (
          <div className="note note--accent schedule-controls__other">
            <span>
              Вы смотрите расписание группы <b>{shortGroup(group)}</b>. Ваша группа — {shortGroup(myGroup)}.
            </span>
            <span className="schedule-controls__other-actions">
              <button type="button" className="link-btn" onClick={() => setGroup(myGroup)}>Вернуться к своей</button>
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  update({ group });
                  toast.success('Группа изменена', { text: `Теперь ваша группа — ${group}` });
                }}
              >
                <Star size={13} aria-hidden /> Сделать моей группой
              </button>
            </span>
          </div>
        )}
        <WeekNavigator schedule={schedule} week={week} currentWeek={currentWeek} onChange={goWeek} />
      </section>

      <div className="week-summary">
        <div className="week-summary__title">
          <CalendarRange size={18} aria-hidden />
          <h2>
            Неделя {week}
            <span>
              {formatDayMonth(range.from)} – {formatDayMonth(range.to)} · {week % 2 ? 'нечётная' : 'чётная'}
            </span>
          </h2>
          {week === currentWeek && <Badge tone="accent">Текущая</Badge>}
          {preliminary && (
            <Badge tone="warning" icon={Info} title={p?.note}>
              Предварительное расписание
            </Badge>
          )}
        </div>
        <div className="week-summary__meta">
          <span className="week-summary__total">
            {pluralize(all.length, ['занятие', 'занятия', 'занятий'])} · группа {shortGroup(group)}
          </span>
          {typeCounts.length > 1 && (
            <div className="chips-row" aria-label="Показывать типы занятий">
              {typeCounts.map(({ type, count }) => {
                const off = hiddenTypes.has(type);
                return (
                  <button key={type} type="button" className={`chip chip--type ${off ? 'is-off' : 'is-on'}`} aria-pressed={!off} onClick={() => toggleType(type)} style={{ '--c': TYPE_COLORS[type] }}>
                    <i aria-hidden />
                    {type} · {count}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {preliminary && (
        <p className="note note--warning">
          Недели {p.fromWeek}–{p.toWeek} в исходном расписании колледжа отмечены как предварительный вариант
          {p.since ? ` (действует с ${formatDayMonth(parseISODate(p.since))})` : ''}. Занятия могут измениться.
        </p>
      )}

      {all.length === 0 ? (
        <EmptyState icon={CalendarRange} title="На этой неделе занятий нет" text="В исходном расписании для этой группы на неделю нет ни одного занятия." />
      ) : lessons.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="Все типы занятий скрыты"
          text="Включите хотя бы один тип занятий выше."
          action={<Button onClick={() => setHiddenTypes(new Set())}>Показать все</Button>}
        />
      ) : view === 'grid' ? (
        <WeekGrid {...viewProps} />
      ) : (
        <>
          {narrow && <DayJump schedule={schedule} week={week} lessons={lessons} today={today} />}
          <DayList {...viewProps} />
        </>
      )}

      <p className="source-note">
        Источник: <a href={schedule.meta.source} target="_blank" rel="noreferrer">расписание 1 курса Digital College</a>, перенесено {formatDayMonth(parseISODate(schedule.meta.importedAt))}. Суббота не показывается.
      </p>

      {opened && <LessonDetailsModal schedule={schedule} group={group} lesson={opened.lesson} date={opened.date} onClose={() => setOpened(null)} />}
    </>
  );
}
