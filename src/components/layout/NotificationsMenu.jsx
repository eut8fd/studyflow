import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarClock, CheckCheck, CircleAlert, Clock, Info } from 'lucide-react';
import { useNavigation } from '../../context/NavigationContext.jsx';
import { useNotifications } from '../../context/NotificationsContext.jsx';
import { IconButton } from '../ui/Button.jsx';

const ICONS = { danger: CircleAlert, warning: Clock, accent: CalendarClock, info: Info };

export function NotificationsMenu() {
  const { items, readSet, unread, markRead, markAllRead } = useNotifications();
  const { navigate } = useNavigation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (n) => {
    markRead([n.id]);
    setOpen(false);
    navigate(n.route, n.taskId ? { task: n.taskId } : undefined);
  };

  return (
    <div className="popover-wrap" ref={ref}>
      <IconButton
        icon={Bell}
        label={unread ? `Уведомления: ${unread} новых` : 'Уведомления'}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        badge={unread}
      />
      {open && (
        <div className="popover notif" role="dialog" aria-label="Уведомления">
          <div className="notif__head">
            <span className="notif__title">Уведомления</span>
            {unread > 0 && (
              <button type="button" className="link-btn" onClick={markAllRead}>
                <CheckCheck size={14} aria-hidden /> Прочитать все
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div className="notif__empty">
              <Bell size={20} aria-hidden />
              <p>Всё спокойно</p>
              <span>Здесь появятся напоминания о сроках заданий и ближайших занятиях</span>
            </div>
          ) : (
            <ul className="notif__list">
              {items.map((n) => {
                const Icon = ICONS[n.kind] || Info;
                const isRead = readSet.has(n.id);
                return (
                  <li key={n.id}>
                    <button type="button" className={`notif__item notif__item--${n.kind} ${isRead ? 'is-read' : ''}`} onClick={() => go(n)}>
                      <span className="notif__icon" aria-hidden>
                        <Icon size={16} />
                      </span>
                      <span className="notif__body">
                        <span className="notif__item-title">{n.title}</span>
                        <span className="notif__text">{n.text}</span>
                      </span>
                      {!isRead && <span className="notif__dot" aria-label="Новое" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
