// Шкала: заполненная часть и дорожка того же цвета, только светлее —
// так видно и сделанное, и оставшееся.
export function ProgressBar({ value, max = 100, label, color, size = 'md', className = '' }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={`progress progress--${size} ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      style={color ? { '--progress-color': color } : undefined}
    >
      <div className="progress__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
