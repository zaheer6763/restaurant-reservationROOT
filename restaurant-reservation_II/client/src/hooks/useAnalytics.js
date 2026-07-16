import { useQuery } from '@tanstack/react-query';
import { getAnalyticsOverview } from '@services/admin/analytics.service';

export const useAnalyticsOverview = (days) =>
  useQuery({
    queryKey: ['admin', 'analytics', 'overview', days],
    queryFn: () => getAnalyticsOverview(days),
  });
