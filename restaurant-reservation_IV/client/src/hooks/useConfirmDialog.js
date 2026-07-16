import { useState, useCallback } from 'react';

/**
 * Manages the open/pending-action state for a ConfirmDialog so pages
 * don't each reinvent "store the pending callback, clear it on
 * confirm/cancel." Usage:
 *
 *   const { confirmState, requestConfirm, handleConfirm, handleCancel } = useConfirmDialog();
 *   requestConfirm({ message: 'Cancel this?', onConfirm: () => doCancel() });
 *   <ConfirmDialog isOpen={Boolean(confirmState)} message={confirmState?.message}
 *     onConfirm={handleConfirm} onCancel={handleCancel} />
 */
export const useConfirmDialog = () => {
  const [confirmState, setConfirmState] = useState(null);

  const requestConfirm = useCallback((state) => setConfirmState(state), []);

  const handleConfirm = useCallback(() => {
    confirmState?.onConfirm?.();
    setConfirmState(null);
  }, [confirmState]);

  const handleCancel = useCallback(() => setConfirmState(null), []);

  return { confirmState, requestConfirm, handleConfirm, handleCancel };
};
