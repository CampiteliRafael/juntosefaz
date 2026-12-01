'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { getUnreadNotificationCount } from '@/lib/notification-client';

export function NotificationBell() {
  const { user, loading } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [countError, setCountError] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      setCountError(false);
      return;
    }
    try {
      setUnreadCount(await getUnreadNotificationCount());
      setCountError(false);
    } catch {
      // Do not represent an unavailable count as a genuine zero.
      setCountError(true);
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
        countError
          ? 'Notificações, contagem indisponível'
          : unreadCount > 0
            ? `Notificações, ${unreadCount} não lidas`
            : 'Notificações'
      }
    >
      <span aria-hidden="true">♢</span>
      <span>Notificações</span>
      {countError ? (
        <span className="notification-count-error">Contagem indisponível</span>
      ) : unreadCount > 0 ? (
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
