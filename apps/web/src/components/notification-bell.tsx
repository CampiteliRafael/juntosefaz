'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { getUnreadNotificationCount } from '@/lib/notification-client';

export function NotificationBell() {
  const { user, loading } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      setUnreadCount(await getUnreadNotificationCount());
    } catch {
      setUnreadCount(0);
    }
  }, [user]);

  useEffect(() => {
    if (loading) return;
    void refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('notifications:updated', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('notifications:updated', refresh);
    };
  }, [loading, refresh]);

  if (loading || !user) return null;

  return (
    <Link
      className="notification-bell"
      href="/notifications"
      aria-label={
        unreadCount > 0
          ? `Notificações, ${unreadCount} não lidas`
          : 'Notificações'
      }
    >
      <span aria-hidden="true">♢</span>
      <span>Notificações</span>
      {unreadCount > 0 ? (
        <span
          className="notification-badge"
          aria-label={`${unreadCount} não lidas`}
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
