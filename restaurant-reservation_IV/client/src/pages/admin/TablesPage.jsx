import { useState } from 'react';
import toast from 'react-hot-toast';

import { useAdminTables, useCreateTable, useUpdateTable, useDeleteTable } from '@hooks/useAdminTables';
import { useConfirmDialog } from '@hooks/useConfirmDialog';
import TableFormModal from '@components/admin/TableFormModal';
import Skeleton from '@components/ui/Skeleton';
import EmptyState from '@components/ui/EmptyState';
import Button from '@components/ui/Button';
import ConfirmDialog from '@components/ui/ConfirmDialog';

const STATUS_STYLES = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  inactive: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
};

const AdminTablesPage = () => {
  const { data: tables, isLoading, isError } = useAdminTables();
  const createMutation = useCreateTable();
  const updateMutation = useUpdateTable();
  const deleteMutation = useDeleteTable();
  const { confirmState, requestConfirm, handleConfirm, handleCancel } = useConfirmDialog();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);

  const openCreateModal = () => {
    setEditingTable(null);
    setModalOpen(true);
  };

  const openEditModal = (table) => {
    setEditingTable(table);
    setModalOpen(true);
  };

  const handleSubmit = (values) => {
    if (editingTable) {
      updateMutation.mutate(
        { tableId: editingTable.id, ...values },
        {
          onSuccess: () => {
            toast.success(`Table ${values.tableNumber} updated`);
            setModalOpen(false);
          },
          onError: (err) => toast.error(err.message || 'Could not update table'),
        }
      );
    } else {
      createMutation.mutate(values, {
        onSuccess: () => {
          toast.success(`Table ${values.tableNumber} added`);
          setModalOpen(false);
        },
        onError: (err) => toast.error(err.message || 'Could not add table'),
      });
    }
  };

  const handleDeleteClick = (table) => {
    requestConfirm({
      message: `Delete Table ${table.tableNumber}? This only works if it has no reservation history.`,
      onConfirm: () => {
        deleteMutation.mutate(table.id, {
          onSuccess: () => toast.success(`Table ${table.tableNumber} deleted`),
          onError: (err) => toast.error(err.message || 'Could not delete table'),
        });
      },
    });
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Tables</h1>
        <Button onClick={openCreateModal}>Add Table</Button>
      </div>

      <div className="mt-6">
        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 5 }).map((_, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        )}

        {isError && (
          <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            Couldn&apos;t load tables right now. Please try refreshing the page.
          </p>
        )}

        {!isLoading && !isError && tables.length === 0 && (
          <EmptyState
            title="No tables yet"
            description="Add your first table to start taking reservations."
          />
        )}

        {!isLoading && !isError && tables.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => (
              <div
                key={table.id}
                className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    Table {table.tableNumber}
                  </h3>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[table.status]}`}
                  >
                    {table.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  Seats {table.capacity}
                </p>

                <div className="mt-4 flex gap-2">
                  <Button variant="secondary" onClick={() => openEditModal(table)}>
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    disabled={deleteMutation.isPending}
                    onClick={() => handleDeleteClick(table)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <TableFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        table={editingTable}
        onSubmit={handleSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title="Delete table?"
        message={confirmState?.message}
        confirmLabel="Yes, delete it"
        cancelLabel="Never mind"
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
};

export default AdminTablesPage;
