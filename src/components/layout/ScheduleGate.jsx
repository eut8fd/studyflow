import { RefreshCw, TriangleAlert } from 'lucide-react';
import { useScheduleState } from '../../context/ScheduleContext.jsx';
import { Button } from '../ui/Button.jsx';
import { PageSkeleton } from '../ui/Loaders.jsx';

// Разделы опираются на расписание: пока оно грузится — заглушка,
// при ошибке — причина и повтор, а не пустой экран
export function ScheduleGate({ children }) {
  const { status, error, reload } = useScheduleState();
  if (status === 'loading') return <PageSkeleton />;
  if (status === 'error') {
    return (
      <div className="crash" role="alert">
        <div className="crash__icon" aria-hidden>
          <TriangleAlert size={22} />
        </div>
        <h2>Не удалось загрузить расписание</h2>
        <p>Проверьте подключение к интернету и попробуйте ещё раз. Задания и настройки при этом не пострадают.</p>
        {error?.message && <p className="crash__detail">{error.message}</p>}
        <div className="crash__actions">
          <Button variant="primary" icon={RefreshCw} onClick={reload}>Повторить</Button>
        </div>
      </div>
    );
  }
  return children;
}
