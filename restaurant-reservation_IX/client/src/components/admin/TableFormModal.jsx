import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';

import { tableFormSchema } from '@utils/tableSchemas';
import Modal from '@components/ui/Modal';
import FormInput from '@components/ui/FormInput';
import Button from '@components/ui/Button';

/**
 * Shared modal for both "create table" (table=null) and "edit table"
 * (table set) — same form, different submit behavior decided by the caller.
 */
const TableFormModal = ({ isOpen, onClose, table, onSubmit, isSubmitting }) => {
  const isEditing = Boolean(table);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(tableFormSchema),
    defaultValues: { tableNumber: '', capacity: '', status: 'active' },
  });

  // Repopulate the form whenever a different table is opened for editing,
  // and reset to blank defaults when the modal opens for "create new".
  useEffect(() => {
    if (isOpen) {
      reset(
        table
          ? { tableNumber: table.tableNumber, capacity: table.capacity, status: table.status }
          : { tableNumber: '', capacity: '', status: 'active' }
      );
    }
  }, [isOpen, table, reset]);

  const submit = (values) => onSubmit(values);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? 'Edit Table' : 'Add Table'}>
      <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4" noValidate>
        <FormInput
          id="tableNumber"
          type="number"
          label="Table number"
          min={1}
          error={errors.tableNumber?.message}
          {...register('tableNumber')}
        />
        <FormInput
          id="capacity"
          type="number"
          label="Capacity"
          min={1}
          max={50}
          error={errors.capacity?.message}
          {...register('capacity')}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="status" className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Status
          </label>
          <select
            id="status"
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            {...register('status')}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="mt-2 flex gap-3">
          <Button type="submit" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add table'}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TableFormModal;
