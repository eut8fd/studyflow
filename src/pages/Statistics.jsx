import { useMemo } from 'react';
import { CircleAlert, CircleCheck, CircleDot, ClipboardList, ListTodo, Percent, Plus } from 'lucide-react';
import { useClock } from '../context/ClockContext.jsx';
import { useSchedule } from '../context/ScheduleContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useTaskEditor } from '../context/TaskEditorContext.jsx';
import { useTasks } from '../context/TasksContext.jsx';
import { formatShort, pluralize } from '../utils/date.js';
import { subjectColor } from '../utils/colors.js';
import { shortGroup } from '../utils/schedule.js';
import { computeStats } from '../utils/tasks.js';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ChartCard } from '../components/charts/ChartCard.jsx';
import { ColumnChart } from '../components/charts/ColumnChart.jsx';
import { MeterList } from '../components/charts/MeterList.jsx';
import { SegmentedBar } from '../components/charts/SegmentedBar.jsx';
import { StatTile } from '../components/charts/StatTile.jsx';
import { LearningStats } from '../components/learning/LearningStats.jsx';

// Все цифры — из заданий и прогресса в этом браузере и из перенесённого расписания.
// Пересчитываются при каждом изменении заданий: отдельного кэша нет.
export default function Statistics() {
  const schedule = useSchedule();
  const { today } = useClock();
  const { settings } = useSettings();
  const { tasks } = useTasks();
  const { openCreate } = useTaskEditor();
  const group = schedule.resolveGroup(settings.group);

  const stats = useMemo(() => computeStats(tasks, today), [tasks, today]);
  const { counts, percent } = stats;
  const currentWeek = schedule.currentWeek(today);
  const loc = schedule.locate(today);
  const load = useMemo(() => schedule.semesterLoad(group), [schedule, group]);
  const subjectLoad = useMemo(() => schedule.subjectLoad(group), [schedule, group]);
  const prelim = schedule.meta.preliminary;

  const statusParts = [
    { label: 'Выполнено', value: counts.done, color: 'var(--success)', icon: CircleCheck },
    { label: 'Активные', value: counts.active, color: 'var(--accent)', icon: CircleDot },
    { label: 'Просрочено', value: counts.overdue, color: 'var(--danger)', icon: CircleAlert },
  ];

  const weekly = stats.weekly.map((w, i) => ({
    key: w.from.toISOString(),
    label: formatShort(w.from),
    full: `Неделя ${formatShort(w.from)} – ${formatShort(w.to)}${i === stats.weekly.length - 1 ? ' (текущая)' : ''}`,
    value: w.count,
    highlight: i === stats.weekly.length - 1,
  }));

  const semester = load.map((w) => ({
    key: w.week,
    label: String(w.week),
    full: `Неделя ${w.week}${w.preliminary ? ' · предварительное расписание' : ''}${w.week === currentWeek && loc.inSemester ? ' · текущая' : ''}`,
    value: w.count,
    highlight: loc.inSemester && w.week === currentWeek,
  }));
  const totalPairs = load.reduce((s, w) => s + w.count, 0);
  const maxSubject = subjectLoad[0]?.pairs || 0;

  return (
    <>
      <PageHeader
        title="Статистика"
        subtitle="Выполнение заданий и учебная нагрузка — по вашим данным"
        actions={
          <Button variant="primary" icon={Plus} onClick={() => openCreate()}>
            Новое задание
          </Button>
        }
      />

      <div className="stats-grid">
        <StatTile icon={ClipboardList} label="Всего заданий" value={counts.all} note={counts.all ? `по ${pluralize(stats.bySubject.length, ['предмету', 'предметам', 'предметам'])}` : 'пока ни одного'} />
        <StatTile icon={CircleCheck} label="Выполнено" value={counts.done} note={counts.all ? `из ${counts.all}` : '—'} />
        <StatTile icon={Percent} label="Процент выполнения" value={`${percent}%`} note={counts.all ? 'выполнено от всех заданий' : 'появится после первого задания'}>
          <ProgressBar value={counts.done} max={counts.all || 1} label="Процент выполнения" color="var(--success)" />
        </StatTile>
        <StatTile icon={ListTodo} label="Активные" value={counts.active} note="срок ещё не прошёл" />
        <StatTile icon={CircleAlert} label="Просроченные" value={counts.overdue} note={counts.overdue ? 'срок прошёл, не выполнено' : 'всё в срок'} tone={counts.overdue ? 'danger' : undefined} />
      </div>

      {counts.all === 0 ? (
        <section className="card">
          <EmptyState
            icon={ClipboardList}
            title="Статистики по заданиям пока нет"
            text="Графики выполнения строятся по вашим заданиям. Добавьте первое — и цифры обновятся сразу."
            action={
              <Button variant="primary" icon={Plus} onClick={() => openCreate()}>
                Добавить задание
              </Button>
            }
          />
        </section>
      ) : (
        <div className="stats-cols">
          <ChartCard
            title="Статус заданий"
            subtitle={`${pluralize(counts.all, ['задание', 'задания', 'заданий'])} всего`}
            table={{ columns: ['Статус', 'Заданий', 'Доля'], rows: statusParts.map((p) => [p.label, p.value, `${counts.all ? Math.round((p.value / counts.all) * 100) : 0}%`]) }}
          >
            <SegmentedBar parts={statusParts} label="Статус заданий" />
          </ChartCard>

          <ChartCard
            title="Выполнено по неделям"
            subtitle="Последние 8 недель, по дате отметки «выполнено»"
            table={{ columns: ['Неделя', 'Выполнено'], rows: weekly.map((w) => [w.full, w.value]) }}
          >
            <ColumnChart data={weekly} label="Выполнено заданий по неделям" valueLabel={(v) => pluralize(v, ['задание', 'задания', 'заданий'])} height={150} />
          </ChartCard>

          <ChartCard
            title="Прогресс по предметам"
            subtitle="Выполнено из всех заданий по предмету"
            className="stats-cols__wide"
            table={{ columns: ['Предмет', 'Выполнено', 'Всего', 'Просрочено'], rows: stats.bySubject.map((s) => [s.subject, s.done, s.total, s.overdue]) }}
          >
            <MeterList
              rows={stats.bySubject.map((s) => ({
                name: s.subject,
                dot: subjectColor(s.subject),
                value: s.done,
                max: s.total,
                color: 'var(--success)',
                figure: `${s.done} из ${s.total}${s.overdue ? ` · просрочено ${s.overdue}` : ''}`,
              }))}
            />
          </ChartCard>

          <ChartCard
            title="Активные задания по приоритету"
            subtitle="Невыполненные, включая просроченные"
            table={{ columns: ['Приоритет', 'Заданий'], rows: stats.byPriority.map((p) => [p.label, p.active]) }}
          >
            <MeterList
              rows={[...stats.byPriority].reverse().map((p) => ({
                name: p.label,
                value: p.active,
                max: Math.max(1, counts.active + counts.overdue),
                color: `var(--prio-${p.id})`,
                figure: String(p.active),
              }))}
            />
          </ChartCard>
        </div>
      )}

      <LearningStats />

      <h2 className="section-heading">Учебная нагрузка · группа {shortGroup(group)}</h2>
      <div className="stats-cols">
        <ChartCard
          title="Пар в неделю за семестр"
          subtitle={`${pluralize(totalPairs, ['пара', 'пары', 'пар'])} за ${schedule.totalWeeks} недель, пн–пт`}
          className="stats-cols__wide"
          table={{ columns: ['Неделя', 'Пар'], rows: semester.map((w) => [w.full, w.value]) }}
        >
          <ColumnChart
            data={semester}
            label="Пар в неделю"
            valueLabel={(v) => pluralize(v, ['пара', 'пары', 'пар'])}
            band={prelim ? { from: prelim.fromWeek - 1, to: prelim.toWeek - 1, label: 'Предварительное расписание' } : null}
          />
        </ChartCard>

        <ChartCard
          title="Пары по предметам"
          subtitle="Сколько пар каждого предмета в семестре"
          className="stats-cols__wide"
          table={{ columns: ['Предмет', 'Пар за семестр'], rows: subjectLoad.map((s) => [s.subject, s.pairs]) }}
        >
          <MeterList rows={subjectLoad.map((s) => ({ name: s.subject, dot: subjectColor(s.subject), value: s.pairs, max: maxSubject, figure: String(s.pairs) }))} />
        </ChartCard>
      </div>
    </>
  );
}
