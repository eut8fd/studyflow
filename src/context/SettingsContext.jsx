import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { KEYS } from '../utils/storage.js';
import { DEFAULT_SETTINGS, normalizeSettings } from '../utils/settings.js';
import { useToast } from './ToastContext.jsx';

const SettingsCtx = createContext(null);
const normalize = (v) => normalizeSettings(v);

export function SettingsProvider({ children }) {
  const toast = useToast();
  const [settings, setSettings, resetSettings] = useLocalStorage(KEYS.settings, DEFAULT_SETTINGS, {
    normalize,
    onError: (msg) => toast.error('Настройки не сохранены', { text: msg }),
  });
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolvedTheme = settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.density = settings.density;
    root.dataset.motion = settings.motion ? 'on' : 'off';
    root.style.setProperty('--accent', settings.accent);
    root.style.colorScheme = resolvedTheme;
    const meta = document.querySelector('meta[name="theme-color"]:not([media])') || createThemeMeta();
    meta.content = resolvedTheme === 'dark' ? '#0E0F13' : '#F8F9FC';
  }, [resolvedTheme, settings.density, settings.motion, settings.accent]);

  const update = useCallback((patch) => setSettings((s) => normalizeSettings({ ...s, ...patch })), [setSettings]);

  const value = useMemo(
    () => ({ settings, update, replace: (next) => setSettings(normalizeSettings(next)), reset: resetSettings, resolvedTheme }),
    [settings, update, setSettings, resetSettings, resolvedTheme],
  );
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}

// Мета theme-color без media управляет цветом панели браузера на телефоне
function createThemeMeta() {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  const m = document.createElement('meta');
  m.name = 'theme-color';
  document.head.appendChild(m);
  return m;
}

export function useSettings() {
  return useContext(SettingsCtx);
}
