import { useEffect, useState } from 'react';
import { useNavigation } from '../../context/NavigationContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useKeydown, isTypingTarget } from '../../hooks/useKeydown.js';
import { useTaskEditor } from '../../context/TaskEditorContext.jsx';
import { CommandPalette } from './CommandPalette.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';
import { WelcomeModal } from './WelcomeModal.jsx';

export function AppLayout({ children }) {
  const { route } = useNavigation();
  const { settings } = useSettings();
  const { openCreate } = useTaskEditor();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Выдвижное меню закрывается при переходе в другой раздел
  useEffect(() => setMenuOpen(false), [route.name]);

  useKeydown((e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setPaletteOpen((v) => !v);
      return;
    }
    if (document.body.classList.contains('modal-open') || isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && menuOpen) setMenuOpen(false);
    if (e.key === 'n' || e.key === 'т') {
      e.preventDefault();
      openCreate();
    }
    if (e.key === '/') {
      e.preventDefault();
      setPaletteOpen(true);
    }
  });

  return (
    <div className={`app ${menuOpen ? 'menu-open' : ''}`}>
      <a href="#main" className="skip-link">Перейти к содержимому</a>
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-hidden />
      <div className="main">
        <Topbar onMenu={() => setMenuOpen(true)} onSearch={() => setPaletteOpen(true)} />
        <main id="main" className="content" tabIndex={-1}>
          {children}
        </main>
      </div>
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
      {!settings.onboarded && <WelcomeModal />}
    </div>
  );
}
