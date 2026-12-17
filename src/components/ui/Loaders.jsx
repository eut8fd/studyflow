import { LoaderCircle } from 'lucide-react';

export function Spinner({ size = 20, label = 'Загрузка' }) {
  return (
    <span className="spinner" role="status" aria-label={label}>
      <LoaderCircle className="spin" size={size} aria-hidden />
    </span>
  );
}

export function Skeleton({ width = '100%', height = 14, radius = 8, className = '' }) {
  return <span className={`skeleton ${className}`} style={{ width, height, borderRadius: radius }} aria-hidden />;
}

// Заглушка страницы, пока грузится её код или расписание
export function PageSkeleton() {
  return (
    <div className="page-skeleton" role="status" aria-label="Загрузка страницы">
      <Skeleton width="40%" height={28} />
      <Skeleton width="25%" height={14} />
      <div className="page-skeleton__grid">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={96} radius={14} />
        ))}
      </div>
      <Skeleton height={220} radius={14} />
    </div>
  );
}
