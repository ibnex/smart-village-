import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { SOCKET_URL } from '../lib/api';
import { useAuth } from './AuthContext';

export function SocketBridge() {
  const { user, accessToken } = useAuth();
  const queryClient = useQueryClient();

  const shouldConnect =
    Boolean(accessToken && user) &&
    (user.role === 'citizen' || (user.role === 'officer' && user.accountStatus === 'approved'));

  useEffect(() => {
    if (!shouldConnect) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token: accessToken },
      withCredentials: true,
      transports: ['websocket', 'polling']
    });

    socket.on('notification:new', () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
    });

    socket.on('notification:unread_count', (payload) => {
      if (typeof payload?.unreadCount === 'number') {
        queryClient.setQueryData(['notifications-unread-count'], payload.unreadCount);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [shouldConnect, accessToken, queryClient]);

  return null;
}
