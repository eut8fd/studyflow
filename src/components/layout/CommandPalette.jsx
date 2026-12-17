import { useMemo, useState } from 'react';
import { BookOpen, CalendarCheck, ClipboardList, CornerDownLeft, Moon, Plus, Search } from 'lucide-react';
import { useContent } from '../../context/ContentContext.jsx';
import { searchLessons } from '../../utils/content.js';
import { useClock } from '../../context/ClockContext.jsx';
import { useNavigation } from '../../context/NavigationContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTaskEditor } from '../../context/TaskEditorContext.jsx';
import { useTasks } from '../../context/TasksContext.jsx';
import { formatShort, parseISODate } from '../../utils/date.js';
import { matchesQuery, sortTasks, taskStatus } from '../../utils/tasks.js';
import { Modal } from '../ui/Modal.jsx';
import { navFor } from './nav.js';

const STATUS_LABEL = { done: 'выполнено', overdue: 'просрочено', active: 'активно' };

// Быстрый переход: разделы, действия и поиск по заданиям с клавиатуры
export function CommandPalette({ onClose }) {
  const { navigate } = useNavigation();
  const { openCreate } = useTaskEditor();
  const { tasks } = useTasks();
  const { today } = useClock();
  const { settings, update, resolvedTheme } = useSettings();
  const { content } = useContent();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const has = (s) => !q || s.toLowerCase().includes(q);
    const actions = [
      { id: 'new', group: 'Действия', label: 'Новое задание', icon: Plus, hint: 'N', run: () => openCreate() },
      { id: 'week', group: 'Действия', label: 'Расписание текущей недели', icon: CalendarCheck, run: () => navigate('schedule', { week: 'current' }) },
      {
        id: 'theme',
        group: 'Действия',
        label: resolvedTheme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему',
        icon: Moon,
        run: () => update({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' }),
      },
    ].filter((a) => has(a.label));
    const pages = navFor(settings.role).filter((n) => has(n.label)).map((n) => ({ id: `p-${n.id}`, group: 'Разделы', label: n.label, icon: n.icon, run: () => navigate(n.id) }));
    const found = q ? sortTasks(tasks.filter((t) => matchesQuery(t, q)), 'due', today).slice(0, 8) : [];
    const taskItems = found.map((t) => ({
      id: `t-${t.id}`,
      group: 'Задания',
      label: t.title,
      meta: `${t.subject} · до ${formatShort(parseISODate(t.due))} · ${STATUS_LABEL[taskStatus(t, today)]}`,
      icon: ClipboardList,
      run: () => navigate('homework', { task: t.id }),
    }));
    const lessonItems = q
      ? searchLessons(content, q, 6).map(({ course, lesson }) => ({
          id: `l-${course.id}-${lesson.id}`,
          group: 'Уроки',
          label: lesson.title,
          meta: `${course.title} · ${lesson.kind === 'extra' ? 'дополнительная тема' : 'урок'}`,
          icon: BookOpen,
          run: () => navigate('lesson', { course: course.id, id: lesson.id }),
        }))
      : [];
    return [...taskItems, ...lessonItems, ...actions, ...pages];
  }, [query, tasks, today, navigate, openCreate, update, resolvedTheme, content, settings.role]);

  const run = (item) => {
    onClose();
    // Действие — после закрытия окна, чтобы фокус не вернулся в старое место поверх нового окна
    requestAnimationFrame(item.run);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      const next = (active + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      setActive(next);
      document.getElementById(`cmd-${items[next].id}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      run(items[active]);
    }
  };

  let lastGroup = null;
  return (
    <Modal open onClose={onClose} bare size="md" className="palette" label="Поиск и команды">
      <div className="palette__search">
        <Search size={18} aria-hidden />
        <input
          className="palette__input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Найти задание, урок, раздел или действие…"
          aria-label="Поиск"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[active] ? `cmd-${items[active].id}` : undefined}
          data-autofocus
        />
        <kbd>Esc</kbd>
      </div>
      <ul className="palette__list" id="palette-list" role="listbox" aria-label="Результаты">
        {items.length === 0 && <li className="palette__empty">Ничего не найдено по запросу «{query}»</li>}
        {items.map((item, i) => {
          const showGroup = item.group !== lastGroup;
          lastGroup = item.group;
          const Icon = item.icon;
          return (
            <li key={item.id} role="presentation">
              {showGroup && <div className="palette__group">{item.group}</div>}
              <div
                id={`cmd-${item.id}`}
                role="option"
                aria-selected={i === active}
                className={`palette__item ${i === active ? 'is-active' : ''}`}
                onMouseMove={() => setActive(i)}
                onClick={() => run(item)}
              >
                <Icon size={16} aria-hidden />
                <span className="palette__label">
                  <span>{item.label}</span>
                  {item.meta && <span className="palette__meta">{item.meta}</span>}
                </span>
                {item.hint && <kbd>{item.hint}</kbd>}
                {i === active && <CornerDownLeft size={14} className="palette__enter" aria-hidden />}
              </div>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
