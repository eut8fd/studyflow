import { X } from 'lucide-react';
import { useClock } from '../../context/ClockContext.jsx';
import { useNavigation } from '../../context/NavigationContext.jsx';
import { useScheduleState } from '../../context/ScheduleContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTasks } from '../../context/TasksContext.jsx';
import { routeHref } from '../../hooks/useHashRoute.js';
import { displayName, initials } from '../../utils/settings.js';
import { shortGroup } from '../../utils/schedule.js';
import { countByFilter } from '../../utils/tasks.js';
import { Logo } from './Logo.jsx';
import { activeSection, navFor } from './nav.js';

export function Sidebar({ open, onClose }) {
  const { route } = useNavigation();
  const { settings } = useSettings();
  const { schedule } = useScheduleState();
  const { tasks } = useTasks();
  const { today } = useClock();
  const counts = countByFilter(tasks, today);
  const group = schedule ? schedule.resolveGroup(settings.group) : settings.group;
  const loc = schedule?.locate(today);
  const name = displayName(settings);

  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Главное меню">
      <div className="sidebar__brand">
        <Logo />
        <div className="sidebar__brand-text">
          <span className="sidebar__product">StudyFlow</span>
          <span className="sidebar__college">College</span>
        </div>
        <button type="button" className="icon-btn icon-btn--ghost sidebar__close" onClick={onClose} aria-label="Закрыть меню">
          <X size={18} aria-hidden />
        </button>
      </div>

      <nav className="sidebar__nav">
        <p className="sidebar__label">Меню</p>
        {navFor(settings.role).map((item) => {
          const active = activeSection(route.name) === item.id;
          const Icon = item.icon;
          const badge = item.id === 'homework' ? counts.active + counts.overdue : 0;
          return (
            <a key={item.id} href={routeHref(item.id)} className={`nav-item ${active ? 'is-active' : ''}`} aria-current={active ? 'page' : undefined} onClick={onClose}>
              <Icon size={18} aria-hidden />
              <span>{item.label}</span>
              {badge > 0 && (
                <span className={`nav-item__badge ${counts.overdue ? 'is-danger' : ''}`} aria-label={`${badge} невыполненных`}>
                  {badge}
                </span>
              )}
            </a>
          );
        })}
      </nav>

      {loc && (
        <div className="sidebar__week">
          {loc.inSemester ? (
            <>
              <span className="sidebar__week-num">Неделя {loc.week}</span>
              <span className="sidebar__week-of">из {schedule.totalWeeks}</span>
              <div className="sidebar__week-bar">
                <div style={{ width: `${(loc.week / schedule.totalWeeks) * 100}%` }} />
              </div>
            </>
          ) : (
            <span className="sidebar__week-of">{loc.before ? 'Семестр ещё не начался' : 'Семестр завершён'}</span>
          )}
        </div>
      )}

      <a href={routeHref('settings')} className="profile" onClick={onClose} title="Профиль и настройки">
        <span className="avatar" aria-hidden>{initials(name)}</span>
        <span className="profile__text">
          <span className="profile__name">{name}</span>
          <span className="profile__group">{settings.role === 'teacher' ? 'Преподаватель' : `Группа ${shortGroup(group)}`}</span>
        </span>
      </a>
    </aside>
  );
}
