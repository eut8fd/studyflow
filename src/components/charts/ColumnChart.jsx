import { useState } from 'react';

function niceMax(v) {
  if (v <= 4) return 4;
  const step = v <= 10 ? 2 : v <= 20 ? 5 : v <= 50 ? 10 : 20;
  return Math.ceil(v / step) * step;
}

// Столбцы одного ряда. Подписи значений — только у выделенного столбца и
// у максимума, остальное — по наведению или фокусу и в таблице.
// band — подсвеченный диапазон столбцов с подписью (например, предварительные недели).
export function ColumnChart({ data, label, valueLabel = (v) => v, band, height = 180 }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [0, max / 2, max];
  const maxIdx = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const n = data.length;

  return (
    <div className={`cchart ${band ? 'has-band' : ''}`} style={{ '--h': `${height}px` }}>
      <div className="cchart__plot" role="list" aria-label={label}>
        <div className="cchart__grid" aria-hidden>
          {ticks.map((t) => (
            <div key={t} className="cchart__tick" style={{ bottom: `${(t / max) * 100}%` }}>
              <span>{t}</span>
            </div>
          ))}
        </div>
        {band && (
          <div className="cchart__band" style={{ left: `${(band.from / n) * 100}%`, width: `${((band.to - band.from + 1) / n) * 100}%` }} aria-hidden>
            <span>{band.label}</span>
          </div>
        )}
        <div className="cchart__cols">
          {data.map((d, i) => {
            const showValue = d.highlight || (i === maxIdx && d.value > 0) || hover === i;
            return (
              <div
                key={d.key}
                className={`cchart__col ${d.highlight ? 'is-highlight' : ''} ${hover === i ? 'is-hover' : ''}`}
                role="listitem"
                tabIndex={0}
                aria-label={`${d.full || d.label}: ${valueLabel(d.value)}`}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                <div className={`cchart__bar ${d.value === 0 ? 'is-zero' : ''}`} style={{ height: `${(d.value / max) * 100}%` }}>
                  {showValue && <span className="cchart__value">{d.value}</span>}
                </div>
                {hover === i && (
                  <div className="cchart__tip" role="tooltip">
                    <b>{valueLabel(d.value)}</b>
                    <span>{d.full || d.label}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="cchart__labels" aria-hidden>
        {data.map((d) => (
          <span key={d.key} className={d.highlight ? 'is-highlight' : ''}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}
