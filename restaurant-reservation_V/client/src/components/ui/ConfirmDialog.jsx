import Modal from './Modal';
import Button from './Button';

/**
 * Reusable confirmation dialog, replacing native window.confirm() calls
 * with something consistent, styleable, and dark-mode aware. Usage:
 *
 *   const [confirmState, setConfirmState] = useState(null);
 *   setConfirmState({ message: '...', onConfirm: () => doTheThing() });
 *   <ConfirmDialog
 *     isOpen={Boolean(confirmState)}
 *     message={confirmState?.message}
 *     onConfirm={() => { confirmState.onConfirm(); setConfirmState(null); }}
 *     onCancel={() => setConfirmState(null)}
 *   />
 */
const ConfirmDialog = ({
  isOpen,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) => (
  <Modal isOpen={isOpen} onClose={onCancel} title={title}>
    {message && <p className="text-sm text-gray-600 dark:text-gray-300">{message}</p>}
    <div className="mt-5 flex gap-3">
      <Button variant={variant} onClick={onConfirm} className="flex-1">
        {confirmLabel}
      </Button>
      <Button variant="secondary" onClick={onCancel} className="flex-1">
        {cancelLabel}
      </Button>
    </div>
  </Modal>
);

export default ConfirmDialog;
