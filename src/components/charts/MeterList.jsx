// Список шкал: название, полоса, число. Полосы выровнены, на узком
// экране полоса уходит под название.
export function MeterList({ rows, emptyText }) {
  if (!rows.length) return <p className="muted">{emptyText}</p>;
  return (
    <ul className="meters">
      {rows.map((r) => {
        const pct = r.max > 0 ? Math.min(100, (r.value / r.max) * 100) : 0;
        return (
          <li key={r.name} className="meter">
            <span className="meter__name" title={r.name}>
              {r.dot && <i style={{ background: r.dot }} aria-hidden />}
              <span>{r.name}</span>
            </span>
            <span
              className="meter__track"
              role="meter"
              aria-label={r.name}
              aria-valuemin={0}
              aria-valuemax={r.max}
              aria-valuenow={r.value}
              aria-valuetext={r.figure}
              style={r.color ? { '--meter-color': r.color } : undefined}
            >
              <span className="meter__fill" style={{ width: `${pct}%` }} />
            </span>
            <span className="meter__figure">{r.figure}</span>
          </li>
        );
      })}
    </ul>
  );
}
