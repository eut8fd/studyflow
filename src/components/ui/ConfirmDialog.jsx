import { TriangleAlert } from 'lucide-react';
import { Button } from './Button.jsx';
import { Modal } from './Modal.jsx';

export function ConfirmDialog({ open, title, text, confirmLabel = 'Подтвердить', cancelLabel = 'Отмена', tone = 'danger', onConfirm, onCancel, children }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      className="confirm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} data-autofocus>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="confirm__body">
        {tone === 'danger' && (
          <div className="confirm__icon" aria-hidden>
            <TriangleAlert size={20} />
          </div>
        )}
        <div>
          {text && <p className="confirm__text">{text}</p>}
          {children}
        </div>
      </div>
    </Modal>
  );
}
