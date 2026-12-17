import { useRef } from 'react';

// Переключатель из нескольких вариантов (radiogroup): стрелки двигают выбор
export function Segmented({ value, onChange, options, label, size = 'md', className = '' }) {
  const ref = useRef(null);
  const onKeyDown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length];
    onChange(next.value);
    requestAnimationFrame(() => ref.current?.querySelector('[aria-checked="true"]')?.focus());
  };
  return (
    <div ref={ref} className={`segmented segmented--${size} ${className}`} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o) => {
        const on = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={`segmented__item ${on ? 'is-on' : ''}`}
            onClick={() => onChange(o.value)}
            title={o.title}
          >
            {Icon && <Icon size={15} aria-hidden />}
            {o.label && <span>{o.label}</span>}
            {o.count != null && <span className="segmented__count">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
