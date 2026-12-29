import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);
const SYNC_CHANNEL = 'throttlex_notifications_sync';
const SYNC_STORAGE_KEY = 'throttlex_notif_sync_ts';
const POLL_INTERVAL_MS = 12000; // 12 seconds live polling

export function NotificationProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const channelRef = useRef(null);
  const inFlightRef = useRef(false);

  const broadcastSync = useCallback((action = 'refresh') => {
    try {
      channelRef.current?.postMessage({ action, ts: Date.now(), userId: user?._id || user?.id });
    } catch {}
    try {
      localStorage.setItem(SYNC_STORAGE_KEY, `${action}:${Date.now()}`);
    } catch {}
  }, [user]);

  const fetchNotifications = useCallback(
    async ({ silent = false, targetPage = 1, append = false, sync = false } = {}) => {
      if (!isAuthenticated) {
        setNotifications([]);
        setUnreadCount(0);
        setHasMore(false);
        return;
      }
      if (inFlightRef.current && silent) return;
      inFlightRef.current = true;
      if (!silent) setLoading(true);
      try {
        const res = await api.getNotifications({
          page: targetPage,
          limit: 30,
          ...(sync ? { sync: 'true' } : {})
        });
        const list = Array.isArray(res?.notifications) ? res.notifications : [];
        setNotifications((prev) => {
          if (!append) return list;
          const seen = new Set(prev.map((n) => n._id));
          return [...prev, ...list.filter((n) => !seen.has(n._id))];
        });
        setUnreadCount(
          typeof res?.unreadCount === 'number'
            ? res.unreadCount
            : list.filter((n) => !n.isRead).length
        );
        setPage(targetPage);
        setHasMore(Boolean(res?.pagination?.hasMore));
        setError('');
      } catch (err) {
        console.error('Failed to load notifications:', err);
        if (!silent) setError(err?.message || 'Unable to load notifications.');
      } finally {
        inFlightRef.current = false;
        if (!silent) setLoading(false);
      }
    },
    [isAuthenticated]
  );

  // Initial fetch + live 12s polling (pauses when tab is hidden) + visibility/focus refresh
  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setHasMore(false);
      setError('');
      return;
    }

    fetchNotifications({ silent: false, sync: true });

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchNotifications({ silent: true });
      }
    };
    const handleFocus = () => fetchNotifications({ silent: true });

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    // Cross-tab synchronization via BroadcastChannel + localStorage fallback
    let bc = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel(SYNC_CHANNEL);
        bc.onmessage = () => fetchNotifications({ silent: true });
        channelRef.current = bc;
      } catch {}
    }
    const handleStorage = (e) => {
      if (e.key === SYNC_STORAGE_KEY) {
        fetchNotifications({ silent: true });
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('storage', handleStorage);
      if (bc) {
        bc.close();
        channelRef.current = null;
      }
    };
  }, [isAuthenticated, fetchNotifications]);

  const markAsRead = useCallback(
    async (id) => {
      if (!id) return;
      const target = notifications.find((n) => n._id === id);
      if (target?.isRead) return;

      const prevNotifications = notifications;
      const prevUnread = unreadCount;
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        const res = await api.markAsRead(id);
        if (typeof res?.unreadCount === 'number') setUnreadCount(res.unreadCount);
        broadcastSync('read');
      } catch (err) {
        console.error('markAsRead failed:', err);
        setNotifications(prevNotifications);
        setUnreadCount(prevUnread);
      }
    },
    [notifications, unreadCount, broadcastSync]
  );

  const markAllAsRead = useCallback(async () => {
    const prevNotifications = notifications;
    const prevUnread = unreadCount;
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, readAt: n.readAt || new Date().toISOString() }))
    );
    setUnreadCount(0);

    try {
      await api.markAllAsRead();
      broadcastSync('read-all');
    } catch (err) {
      console.error('markAllAsRead failed:', err);
      setNotifications(prevNotifications);
      setUnreadCount(prevUnread);
      setError('Failed to mark all as read.');
    }
  }, [notifications, unreadCount, broadcastSync]);

  const dismissNotification = useCallback(
    async (id) => {
      if (!id) return;
      const prevNotifications = notifications;
      const prevUnread = unreadCount;
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      try {
        const res = await api.dismissNotification(id);
        if (typeof res?.unreadCount === 'number') setUnreadCount(res.unreadCount);
        broadcastSync('dismiss');
      } catch (err) {
        console.error('dismissNotification failed:', err);
        setNotifications(prevNotifications);
        setUnreadCount(prevUnread);
        setError('Failed to dismiss notification.');
      }
    },
    [notifications, unreadCount, broadcastSync]
  );

  const clearAllNotifications = useCallback(async () => {
    const prevNotifications = notifications;
    const prevUnread = unreadCount;
    setNotifications([]);
    setUnreadCount(0);
    setHasMore(false);

    try {
      await api.clearAllNotifications();
      broadcastSync('clear-all');
    } catch (err) {
      console.error('clearAllNotifications failed:', err);
      setNotifications(prevNotifications);
      setUnreadCount(prevUnread);
      setError('Failed to clear notifications.');
    }
  }, [notifications, unreadCount, broadcastSync]);

  const loadMore = useCallback(() => {
    if (!hasMore || loading) return;
    fetchNotifications({ silent: false, targetPage: page + 1, append: true });
  }, [hasMore, loading, page, fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        error,
        hasMore,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        dismissNotification,
        clearAllNotifications,
        loadMore
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
