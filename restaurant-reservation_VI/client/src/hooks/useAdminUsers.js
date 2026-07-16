import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getAllUsers } from '@services/admin/user.service';

export const useAdminUsers = (filters) =>
  useQuery({
    queryKey: ['admin', 'users', filters],
    queryFn: () => getAllUsers(filters),
    placeholderData: keepPreviousData,
  });
