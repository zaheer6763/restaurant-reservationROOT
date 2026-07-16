import { useEffect } from 'react';

/**
 * Minimal, dependency-free modal. Closes on backdrop click or Escape.
 * Usage: <Modal isOpen={open} onClose={() => setOpen(false)} title="...">...</Modal>
 */
const Modal = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        {title && <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>}
        <div className={title ? 'mt-4' : ''}>{children}</div>
      </div>
    </div>
  );
};

export default Modal;
