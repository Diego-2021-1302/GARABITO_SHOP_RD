import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import MessageService from '../api/MessageService';

export const useUnreadMessageCount = () => {
  const { isAuthenticated, user } = useAuthStore();
  const isCustomer = user?.role === 'customer';
  const canReadAdminMessages = user?.role === 'admin'
    || (user?.role === 'staff'
      && (!user.permissions || user.permissions.length === 0 || user.permissions.includes('messaging')));

  return useQuery({
    queryKey: ['messages', 'unread-count', user?.id],
    queryFn: async () => {
      if (isCustomer) {
        const { data } = await MessageService.getUserUnreadCount();
        return data.count;
      }
      if (canReadAdminMessages) {
        const { data } = await MessageService.getAdminUnreadCount();
        return data.count;
      }
      return 0;
    },
    enabled: isAuthenticated && (isCustomer || canReadAdminMessages),
    refetchInterval: 10000,
  });
};
