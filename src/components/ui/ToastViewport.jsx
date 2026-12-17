import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

export function ToastViewport({ toasts, onDismiss }) {
  return (
    <div className="toasts" aria-live="polite" aria-relevant="additions">
      {toasts.map((t) => {
        const Icon = ICONS[t.type] || Info;
        return (
          <div key={t.id} className={`toast toast--${t.type} ${t.leaving ? 'is-leaving' : ''}`} role={t.type === 'error' ? 'alert' : 'status'}>
            <Icon size={18} className="toast__icon" aria-hidden />
            <div className="toast__content">
              <p className="toast__title">{t.title}</p>
              {t.text && <p className="toast__text">{t.text}</p>}
            </div>
            {t.action && (
              <button
                type="button"
                className="toast__action"
                onClick={() => {
                  t.action.onClick();
                  onDismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="toast__close" onClick={() => onDismiss(t.id)} aria-label="Скрыть уведомление">
              <X size={14} aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
