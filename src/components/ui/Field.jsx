import { ChevronDown } from 'lucide-react';

export function Field({ label, htmlFor, error, hint, children, required, className = '' }) {
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
          {required && <span className="field__req" aria-hidden> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="field__error" id={htmlFor ? `${htmlFor}-error` : undefined} role="alert">{error}</p>
      ) : (
        hint && <p className="field__hint">{hint}</p>
      )}
    </div>
  );
}

export function Select({ className = '', children, ...rest }) {
  return (
    <div className={`select ${className}`}>
      <select {...rest}>{children}</select>
      <ChevronDown size={16} className="select__chevron" aria-hidden />
    </div>
  );
}
