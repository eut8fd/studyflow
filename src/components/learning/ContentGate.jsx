import { RefreshCw, TriangleAlert } from 'lucide-react';
import { useContent } from '../../context/ContentContext.jsx';
import { Button } from '../ui/Button.jsx';
import { PageSkeleton } from '../ui/Loaders.jsx';

// Разделы с курсами ждут файл материалов: пока он грузится — заглушка,
// при ошибке — причина и повтор
export function ContentGate({ children }) {
  const { status, error, reload } = useContent();
  if (status === 'loading') return <PageSkeleton />;
  if (status === 'error') {
    return (
      <div className="crash" role="alert">
        <div className="crash__icon" aria-hidden>
          <TriangleAlert size={22} />
        </div>
        <h2>Не удалось загрузить курсы</h2>
        <p>Проверьте подключение к интернету и попробуйте ещё раз. Ваш прогресс и задания при этом не пострадают.</p>
        {error?.message && <p className="crash__detail">{error.message}</p>}
        <div className="crash__actions">
          <Button variant="primary" icon={RefreshCw} onClick={reload}>Повторить</Button>
        </div>
      </div>
    );
  }
  return children;
}
