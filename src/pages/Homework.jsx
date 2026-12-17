import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleCheck, ClipboardList, Plus, Search, SearchX, Trash2, X } from 'lucide-react';
import { useClock } from '../context/ClockContext.jsx';
import { useTaskEditor } from '../context/TaskEditorContext.jsx';
import { useTasks } from '../context/TasksContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { diffDays, isoWeekday, parseISODate, pluralize } from '../utils/date.js';
import { FILTERS, SORTS, countByFilter, filterTasks, sortTasks, taskStatus } from '../utils/tasks.js';
import { Button } from '../components/ui/Button.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Select } from '../components/ui/Field.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { TaskRow } from '../components/tasks/TaskRow.jsx';

// Разделы списка при сортировке по сроку — как в планировщиках:
// сначала то, что горит, выполненное — в конце
function sectionOf(task, today) {
  const st = taskStatus(task, today);
  if (st === 'done') return 'Выполнено';
  if (st === 'overdue') return 'Просрочено';
  const d = diffDays(parseISODate(task.due), today);
  if (d === 0) return 'Сегодня';
  if (d === 1) return 'Завтра';
  if (d <= 7 - isoWeekday(today)) return 'На этой неделе';
  if (d <= 14 - isoWeekday(today)) return 'На следующей неделе';
  return 'Позже';
}

const validFilter = (f) => (FILTERS.some((x) => x.id === f) ? f : 'all');

const EMPTY_FILTER_TEXT = {
  active: ['Активных заданий нет', 'Все задания выполнены или ещё не добавлены.'],
  done: ['Выполненных заданий пока нет', 'Отмечайте сделанное галочкой — оно появится здесь.'],
  overdue: ['Просроченных заданий нет', 'Отлично — все сроки соблюдены.'],
};

export default function Homework({ params = {} }) {
  const { tasks, clearCompleted } = useTasks();
  const { today } = useClock();
  const { openCreate } = useTaskEditor();
  const toast = useToast();

  const [filter, setFilter] = useState(() => validFilter(params.filter));
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [sort, setSort] = useState('due');
  const [confirmClear, setConfirmClear] = useState(false);
  const [highlight, setHighlight] = useState(params.task || null);
  const searchRef = useRef(null);

  // Переход из уведомления или поиска: показать конкретное задание
  useEffect(() => {
    if (params.filter) setFilter(validFilter(params.filter));
    if (params.task) {
      setHighlight(params.task);
      // Задание должно быть видно, в каком бы фильтре ни стоял список
      setFilter(params.filter ? validFilter(params.filter) : 'all');
      setQuery('');
      setSubject('');
    }
  }, [params]);

  useEffect(() => {
    if (!highlight) return undefined;
    const t = setTimeout(() => {
      document.getElementById(`task-${highlight}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    const off = setTimeout(() => setHighlight(null), 2600);
    return () => {
      clearTimeout(t);
      clearTimeout(off);
    };
  }, [highlight]);

  const counts = countByFilter(tasks, today);
  const subjects = useMemo(() => [...new Set(tasks.map((t) => t.subject))].sort((a, b) => a.localeCompare(b, 'ru')), [tasks]);
  useEffect(() => {
    if (subject && !subjects.includes(subject)) setSubject('');
  }, [subject, subjects]);

  const visible = useMemo(() => sortTasks(filterTasks(tasks, { filter, query, subject }, today), sort, today), [tasks, filter, query, subject, sort, today]);

  const sections = useMemo(() => {
    if (sort !== 'due') return [{ title: null, items: visible }];
    const out = [];
    for (const t of visible) {
      const s = sectionOf(t, today);
      const last = out[out.length - 1];
      if (last && last.title === s) last.items.push(t);
      else out.push({ title: s, items: [t] });
    }
    return out;
  }, [visible, sort, today]);

  const resetFilters = () => {
    setFilter('all');
    setQuery('');
    setSubject('');
  };

  const filtersActive = query || subject;

  let empty = null;
  if (!tasks.length) {
    empty = (
      <EmptyState
        icon={ClipboardList}
        title="Заданий пока нет"
        text="Добавьте первое задание: предмет, срок и приоритет помогут ничего не забыть. Всё хранится в этом браузере."
        action={
          <Button variant="primary" icon={Plus} onClick={() => openCreate()}>
            Добавить задание
          </Button>
        }
      />
    );
  } else if (!visible.length && filtersActive) {
    empty = (
      <EmptyState
        icon={SearchX}
        title="Ничего не найдено"
        text={query ? `По запросу «${query}» заданий нет${filter !== 'all' ? ' в этом фильтре' : ''}.` : 'В этом фильтре нет заданий по выбранному предмету.'}
        action={<Button onClick={resetFilters}>Сбросить фильтры</Button>}
      />
    );
  } else if (!visible.length) {
    const [title, text] = EMPTY_FILTER_TEXT[filter] || ['Заданий нет', ''];
    empty = <EmptyState icon={CircleCheck} title={title} text={text} />;
  }

  return (
    <>
      <PageHeader
        title="Домашние задания"
        subtitle={
          tasks.length
            ? `${pluralize(counts.active + counts.overdue, ['невыполненное', 'невыполненных', 'невыполненных'])} · выполнено ${counts.done} из ${counts.all}`
            : 'Учёт заданий, сроков и приоритетов'
        }
        actions={
          <Button variant="primary" icon={Plus} onClick={() => openCreate()}>
            Новое задание
          </Button>
        }
      />

      <div className="tasks-toolbar">
        <div className="search-field">
          <Search size={16} aria-hidden />
          <input
            ref={searchRef}
            type="search"
            className="input"
            placeholder="Поиск по названию, предмету, описанию"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Поиск по заданиям"
          />
          {query && (
            <button
              type="button"
              className="search-field__clear"
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
              aria-label="Очистить поиск"
            >
              <X size={14} aria-hidden />
            </button>
          )}
        </div>
        <Select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Фильтр по предмету" className="tasks-toolbar__subject">
          <option value="">Все предметы</option>
          {subjects.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Сортировка" className="tasks-toolbar__sort">
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </Select>
      </div>

      <div className="tasks-filters">
        <Segmented label="Фильтр заданий" value={filter} onChange={setFilter} options={FILTERS.map((f) => ({ value: f.id, label: f.label, count: counts[f.id] }))} className="segmented--scroll" />
        {counts.done > 0 && (
          <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setConfirmClear(true)} className="tasks-filters__clear">
            Удалить выполненные
          </Button>
        )}
      </div>

      {empty || (
        <div className="task-sections">
          {sections.map((s) => (
            <section key={s.title || 'all'} className="task-section" aria-label={s.title || 'Задания'}>
              {s.title && (
                <h2 className={`task-section__title ${s.title === 'Просрочено' ? 'is-danger' : ''}`}>
                  {s.title}
                  <span>{s.items.length}</span>
                </h2>
              )}
              <div className="task-list">
                {s.items.map((t) => (
                  <TaskRow key={t.id} task={t} highlight={t.id === highlight} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Удалить выполненные задания?"
        text={`Будет удалено ${pluralize(counts.done, ['задание', 'задания', 'заданий'])}. Статистика выполненных заданий тоже обнулится.`}
        confirmLabel="Удалить"
        onConfirm={() => {
          clearCompleted();
          setConfirmClear(false);
          toast.success('Выполненные задания удалены');
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}
