import { useState } from 'react';
import { ChartColumn, Table2 } from 'lucide-react';

// Карточка графика с переключателем «график / таблица»: любое значение
// доступно без наведения мыши и для экранного диктора
export function ChartCard({ title, subtitle, table, children, className = '' }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={`card chart-card ${className}`}>
      <header className="card__head">
        <div className="card__titles">
          <h2 className="card__title">{title}</h2>
          {subtitle && <p className="card__subtitle">{subtitle}</p>}
        </div>
        {table && (
          <button type="button" className="chart-toggle" onClick={() => setAsTable((v) => !v)} aria-pressed={asTable} title={asTable ? 'Показать график' : 'Показать таблицей'}>
            {asTable ? <ChartColumn size={15} aria-hidden /> : <Table2 size={15} aria-hidden />}
            <span>{asTable ? 'График' : 'Таблица'}</span>
          </button>
        )}
      </header>
      {asTable && table ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {table.columns.map((c, i) => (
                  <th key={c} className={i ? 'num' : ''}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r) => (
                <tr key={r[0]}>
                  {r.map((v, i) => (
                    <td key={i} className={i ? 'num' : ''}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
}
