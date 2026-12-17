import { forwardRef } from 'react';
import { LoaderCircle } from 'lucide-react';

export const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, loading = false, block = false, className = '', children, type = 'button', disabled, ...rest },
  ref,
) {
  const cls = ['btn', `btn--${variant}`, `btn--${size}`, block && 'btn--block', !children && 'btn--icon', className].filter(Boolean).join(' ');
  return (
    <button ref={ref} type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <LoaderCircle className="spin" size={16} aria-hidden /> : Icon && <Icon size={16} aria-hidden />}
      {children && <span>{children}</span>}
      {IconRight && <IconRight size={16} aria-hidden />}
    </button>
  );
});

export function IconButton({ icon: Icon, label, size = 18, className = '', variant = 'ghost', badge, ...rest }) {
  return (
    <button type="button" className={`icon-btn icon-btn--${variant} ${className}`} aria-label={label} title={label} {...rest}>
      <Icon size={size} aria-hidden />
      {badge ? <span className="icon-btn__badge">{badge > 9 ? '9+' : badge}</span> : null}
    </button>
  );
}
