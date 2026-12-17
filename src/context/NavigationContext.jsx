import { createContext, useContext, useEffect, useMemo } from 'react';
import { useHashRoute } from '../hooks/useHashRoute.js';

const NavCtx = createContext(null);

export function NavigationProvider({ children }) {
  const [route, navigate] = useHashRoute();

  // Новый раздел (и новый урок или курс) открывается с начала, как обычная страница
  const pageId = `${route.name}|${route.params.course || ''}|${route.params.id || ''}`;
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pageId]);

  const value = useMemo(() => ({ route, navigate }), [route, navigate]);
  return <NavCtx.Provider value={value}>{children}</NavCtx.Provider>;
}

export function useNavigation() {
  return useContext(NavCtx);
}
