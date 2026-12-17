import { Menu, Moon, Plus, Search, Sun } from 'lucide-react';
import { useNavigation } from '../../context/NavigationContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTaskEditor } from '../../context/TaskEditorContext.jsx';
import { Button, IconButton } from '../ui/Button.jsx';
import { NAV_BY_ID } from './nav.js';
import { NotificationsMenu } from './NotificationsMenu.jsx';

export function Topbar({ onMenu, onSearch }) {
  const { route } = useNavigation();
  const { update, resolvedTheme } = useSettings();
  const { openCreate } = useTaskEditor();
  const page = NAV_BY_ID[route.name];
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  return (
    <header className="topbar">
      <IconButton icon={Menu} label="Открыть меню" className="topbar__menu" onClick={onMenu} />
      <div className="topbar__title">{page ? page.title : 'Страница не найдена'}</div>

      <button type="button" className="search-trigger" onClick={onSearch} aria-label="Поиск и команды">
        <Search size={16} aria-hidden />
        <span className="search-trigger__text">Поиск заданий и разделов</span>
        <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
      </button>

      <div className="topbar__actions">
        <IconButton icon={Search} label="Поиск" className="topbar__search-icon" onClick={onSearch} />
        <IconButton
          icon={resolvedTheme === 'dark' ? Sun : Moon}
          label={resolvedTheme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          onClick={() => update({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}
        />
        <NotificationsMenu />
        <Button variant="primary" size="sm" icon={Plus} onClick={() => openCreate()} className="topbar__new" title="Новое задание (N)">
          Задание
        </Button>
      </div>
    </header>
  );
}
