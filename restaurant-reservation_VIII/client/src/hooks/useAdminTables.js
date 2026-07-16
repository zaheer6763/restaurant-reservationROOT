import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAllTables,
  createTable,
  updateTable,
  deleteTable,
} from '@services/admin/table.service';

export const ADMIN_TABLES_KEY = ['admin', 'tables'];

export const useAdminTables = () =>
  useQuery({
    queryKey: ADMIN_TABLES_KEY,
    queryFn: getAllTables,
  });

const useInvalidateAdminTables = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ADMIN_TABLES_KEY });
};

export const useCreateTable = () => {
  const invalidate = useInvalidateAdminTables();
  return useMutation({ mutationFn: createTable, onSuccess: invalidate });
};

export const useUpdateTable = () => {
  const invalidate = useInvalidateAdminTables();
  return useMutation({ mutationFn: updateTable, onSuccess: invalidate });
};

export const useDeleteTable = () => {
  const invalidate = useInvalidateAdminTables();
  return useMutation({ mutationFn: deleteTable, onSuccess: invalidate });
};
