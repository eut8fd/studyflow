export function Card({ title, subtitle, action, icon: Icon, className = '', children, as: Tag = 'section', ...rest }) {
  return (
    <Tag className={`card ${className}`} {...rest}>
      {(title || action) && (
        <header className="card__head">
          <div className="card__titles">
            {title && (
              <h2 className="card__title">
                {Icon && <Icon size={16} aria-hidden className="card__title-icon" />}
                {title}
              </h2>
            )}
            {subtitle && <p className="card__subtitle">{subtitle}</p>}
          </div>
          {action && <div className="card__action">{action}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}
