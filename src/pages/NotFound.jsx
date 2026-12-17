import { Compass } from 'lucide-react';
import { routeHref } from '../hooks/useHashRoute.js';
import { EmptyState } from '../components/ui/EmptyState.jsx';

export default function NotFound() {
  return (
    <div className="card">
      <EmptyState
        icon={Compass}
        title="Такой страницы нет"
        text="Возможно, ссылка устарела. Все разделы — в меню слева."
        action={
          <a className="btn btn--primary btn--md" href={routeHref('dashboard')}>
            <span>На главную</span>
          </a>
        }
      />
    </div>
  );
}
