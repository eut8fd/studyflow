import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

// Стек открытых окон: Esc и ловушка фокуса работают только для верхнего,
// прокрутка страницы блокируется, пока открыто хоть одно.
const stack = [];

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, title, description, children, footer, size = 'md', className = '', bare = false, label }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const node = ref.current;
    const prevFocus = document.activeElement;
    stack.push(node);
    document.body.classList.add('modal-open');

    // Фокус — в первое поле формы, иначе на само окно. Сразу, а не в
    // следующем кадре: иначе первые набранные буквы уходят мимо поля
    const first = node.querySelector('[data-autofocus]') || node.querySelector('input, textarea, select') || node;
    first.focus({ preventScroll: true });

    const onKey = (e) => {
      if (stack[stack.length - 1] !== node) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
      } else if (e.key === 'Tab') {
        const items = [...node.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const a = items[0];
        const z = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(node), 1);
      if (!stack.length) document.body.classList.remove('modal-open');
      if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="modal-layer">
      <div className="modal-backdrop" onClick={() => onCloseRef.current?.()} aria-hidden />
      <div
        ref={ref}
        className={`modal modal--${size} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
      >
        {!bare && (
        <header className="modal__head">
          <div>
            {title && <h2 id={titleId} className="modal__title">{title}</h2>}
            {description && <p id={descId} className="modal__desc">{description}</p>}
          </div>
          <button type="button" className="icon-btn icon-btn--ghost modal__close" onClick={() => onCloseRef.current?.()} aria-label="Закрыть">
            <X size={18} aria-hidden />
          </button>
        </header>
        )}
        <div className="modal__body">{children}</div>
        {footer && <footer className="modal__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
