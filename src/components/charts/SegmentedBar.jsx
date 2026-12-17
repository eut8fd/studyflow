// Одно целое, разделённое на части: ширина части — её доля.
// Число внутри печатается, только если часть достаточно широкая.
export function SegmentedBar({ parts, label }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const summary = parts.map((p) => `${p.label}: ${p.value}`).join(', ');
  return (
    <div className="segbar-wrap">
      <div className="segbar" role="img" aria-label={`${label}. ${summary}`}>
        {total === 0 ? (
          <div className="segbar__empty" />
        ) : (
          parts
            .filter((p) => p.value > 0)
            .map((p) => {
              const pct = (p.value / total) * 100;
              return (
                <div key={p.label} className="segbar__part" style={{ width: `${pct}%`, background: p.color }} title={`${p.label}: ${p.value} (${Math.round(pct)}%)`}>
                  {pct >= 14 && <span>{Math.round(pct)}%</span>}
                </div>
              );
            })
        )}
      </div>
      <ul className="legend">
        {parts.map((p) => {
          const Icon = p.icon;
          return (
            <li key={p.label}>
              <i style={{ background: p.color }} aria-hidden />
              {Icon && <Icon size={14} aria-hidden className="legend__icon" />}
              <span className="legend__label">{p.label}</span>
              <b>{p.value}</b>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
