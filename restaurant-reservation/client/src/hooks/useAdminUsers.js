import { useQuery } from '@tanstack/react-query';
import { getAllUsers } from '@services/admin/user.service';

export const useAdminUsers = () =>
  useQuery({
    queryKey: ['admin', 'users'],
    queryFn: getAllUsers,
  });
