// Плитка показателя: подпись, число, пояснение. Если задан href — плитка
// ведёт в раздел, где это число можно разобрать подробнее.
export function StatTile({ icon: Icon, label, value, note, tone, href, children }) {
  const Tag = href ? 'a' : 'div';
  return (
    <Tag className={`stat ${tone ? `stat--${tone}` : ''} ${href ? 'stat--link' : ''}`} href={href}>
      <div className="stat__head">
        <span className="stat__label">{label}</span>
        {Icon && (
          <span className="stat__icon" aria-hidden>
            <Icon size={16} />
          </span>
        )}
      </div>
      <div className="stat__value">{value}</div>
      {children}
      {note && <div className="stat__note">{note}</div>}
    </Tag>
  );
}
