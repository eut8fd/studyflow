export function Badge({ tone = 'neutral', icon: Icon, children, className = '', ...rest }) {
  return (
    <span className={`badge badge--${tone} ${className}`} {...rest}>
      {Icon && <Icon size={12} aria-hidden />}
      {children}
    </span>
  );
}

// Метка предмета: цветная точка + название. Цвет — только у точки,
// текст остаётся основного цвета и читается в обеих темах.
export function SubjectTag({ subject, color, className = '' }) {
  return (
    <span className={`subject-tag ${className}`} title={subject}>
      <i style={{ background: color }} aria-hidden />
      <span>{subject}</span>
    </span>
  );
}
