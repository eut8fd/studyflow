import { useCallback, useEffect, useState } from 'react';

// Навигация через #/адрес: работает на любом статическом хостинге без
// настройки сервера, и кнопка «назад» браузера ведёт себя привычно.
function parse() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  return { name: path.split('/')[0] || 'dashboard', params: Object.fromEntries(new URLSearchParams(query)) };
}

export function useHashRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onHash = () => setRoute(parse());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // replace — без новой записи в истории: «назад» не вернёт на форму,
  // которая уже сохранена (новый урок после сохранения)
  const navigate = useCallback((name, params, { replace = false } = {}) => {
    const q = params ? `?${new URLSearchParams(params)}` : '';
    const next = `#/${name === 'dashboard' ? '' : name}${q}`;
    if (window.location.hash === next) setRoute(parse());
    else if (replace) window.location.replace(next);
    else window.location.hash = next;
  }, []);
  return [route, navigate];
}

export function routeHref(name, params) {
  const q = params ? `?${new URLSearchParams(params)}` : '';
  return `#/${name === 'dashboard' ? '' : name}${q}`;
}
