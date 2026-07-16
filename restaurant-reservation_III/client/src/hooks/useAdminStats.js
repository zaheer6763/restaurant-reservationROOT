import { useQuery } from '@tanstack/react-query';
import { getAdminStats } from '@services/admin/dashboard.service';

export const useAdminStats = () =>
  useQuery({
    queryKey: ['admin', 'dashboard', 'stats'],
    queryFn: getAdminStats,
    // Stats reflect a live "right now" snapshot (occupied tables, etc.) —
    // refresh more eagerly than the default 1-minute staleTime so the
    // dashboard doesn't look stuck if an admin leaves the tab open.
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
  });
