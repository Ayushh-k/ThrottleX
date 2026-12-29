import React, { useEffect, useMemo } from 'react';
import { X } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { LiveNotificationFeed } from './ui/live-notification-feed';

function relativeTime(dateStr) {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const min = Math.max(0, Math.floor(diffMs / 60000));
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d`;
  return new Date(dateStr).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short'
  });
}

function getISTDateKey(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${day}`;
}

function extractAmount(text, metadata) {
  if (metadata && Number.isFinite(Number(metadata.amount)) && Number(metadata.amount) > 0) {
    return Number(metadata.amount);
  }
  const match = String(text || '').match(/₹\s?([\d,]+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const val = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(val) && val > 0 ? val : null;
}

function toLiveNotification(n) {
  const base = {
    id: n._id,
    title: n.title || 'ThrottleX Alert',
    body: n.message || '',
    time: relativeTime(n.createdAt),
    read: Boolean(n.isRead),
    actions: n.link ? [{ label: 'Open', done: 'Opened' }] : undefined
  };

  const nType = n.notificationType || n.type;

  if (
    nType === 'payment_received' ||
    nType === 'payment_pending' ||
    nType === 'settlement_pending' ||
    nType === 'settlement_completed' ||
    nType === 'settlement_due'
  ) {
    const amt = extractAmount(n.message, n.metadata);
    if (amt) {
      return {
        ...base,
        kind: 'payment',
        app:
          nType === 'settlement_completed'
            ? 'Settlement Done'
            : nType === 'settlement_pending' || nType === 'settlement_due'
            ? 'Settlement'
            : 'Payments',
        accent: n.severity === 'urgent' ? '#f43f5e' : '#10b981',
        amount: amt,
        currency: 'INR',
        locale: 'en-IN'
      };
    }
  }

  if (
    nType === 'rental_created' ||
    nType === 'return_today' ||
    nType === 'rental_overdue' ||
    nType === 'rental_returned' ||
    nType === 'rental_due'
  ) {
    const dateRef = n.metadata?.expectedEndDate || n.createdAt;
    return {
      ...base,
      kind: 'calendar',
      app:
        nType === 'rental_overdue'
          ? 'Overdue Rental'
          : nType === 'rental_returned'
          ? 'Returned'
          : nType === 'rental_created'
          ? 'New Rental'
          : 'Rentals',
      accent: n.severity === 'urgent' ? '#f43f5e' : nType === 'rental_returned' ? '#10b981' : '#ff6a1a',
      date: getISTDateKey(dateRef),
      locale: 'en-IN'
    };
  }

  if (
    nType === 'service_due' ||
    nType === 'service_overdue' ||
    nType === 'maintenance_completed' ||
    nType === 'insurance_due'
  ) {
    const isCompleted = nType === 'maintenance_completed';
    return {
      ...base,
      kind: 'delivery',
      app: nType === 'insurance_due' ? 'Insurance' : 'Maintenance',
      accent: n.severity === 'urgent' ? '#f43f5e' : isCompleted ? '#10b981' : '#f59e0b',
      steps: isCompleted ? ['Logged', 'In Shop', 'Done'] : ['Logged', 'Due Soon', 'Overdue'],
      step: isCompleted ? 2 : n.severity === 'urgent' ? 2 : 1
    };
  }

  return {
    ...base,
    kind: 'message',
    app: 'Fleet',
    accent: n.severity === 'urgent' ? '#f43f5e' : '#3b82f6',
    from: 'ThrottleX',
    text: n.message || n.title || ''
  };
}

export default function NotificationDrawer({ isOpen, onClose, onNavigate }) {
  const {
    notifications,
    loading,
    error,
    hasMore,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearAllNotifications,
    loadMore
  } = useNotifications();

  // Refresh immediately every time the Activity Feed opens (never creates duplicates)
  useEffect(() => {
    if (isOpen) {
      fetchNotifications({ silent: notifications.length > 0, sync: true });
    }
  }, [isOpen]);

  const liveItems = useMemo(
    () => (notifications || []).map(toLiveNotification),
    [notifications]
  );

  const byId = useMemo(
    () => new Map((notifications || []).map((n) => [n._id, n])),
    [notifications]
  );

  if (!isOpen) return null;

  const openNotification = (id) => {
    const n = byId.get(id);
    if (!n) return;
    if (!n.isRead) markAsRead(n._id);

    const link = n.link || '';
    if (link.startsWith('/rentals/')) {
      onNavigate('rental-detail', link.split('/')[2]);
    } else if (link.startsWith('/bikes/')) {
      onNavigate('bike-profile', link.split('/')[2]);
    } else if (link === '/settlements') {
      onNavigate('settlements');
    } else if (link === '/maintenance') {
      onNavigate('maintenance');
    } else if (link === '/ledger') {
      onNavigate('ledger');
    } else if (link === '/rentals') {
      onNavigate('rentals');
    } else if (link === '/bikes') {
      onNavigate('bikes');
    } else {
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm animate-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-md h-full flex flex-col p-3 sm:p-4 border-l border-brand-border backdrop-blur-2xl"
        style={{ background: 'var(--cb-bg)' }}
      >
        <div className="flex items-center justify-between gap-2 px-2 pb-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-sm text-[var(--cb-text)] truncate">Activity Feed</h3>
            <p className="text-[11px] text-[var(--cb-faint)] truncate">
              Live rental, payment, and maintenance alerts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center border border-brand-border text-[var(--cb-muted)] hover:text-[var(--cb-text)] transition-colors"
            style={{ background: 'var(--cb-glass)' }}
            aria-label="Close notifications"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <LiveNotificationFeed
          items={liveItems}
          title="Notifications"
          loading={loading && liveItems.length === 0}
          error={error}
          onRetry={() => fetchNotifications({ silent: false, sync: true })}
          hasMore={hasMore}
          onLoadMore={loadMore}
          height="calc(100svh - 10.5rem)"
          onOpen={(id) => openNotification(id)}
          onAction={(id) => openNotification(id)}
          onDismiss={(id) => dismissNotification(id)}
          onReadAll={() => markAllAsRead()}
          onClearAll={() => clearAllNotifications()}
          className="flex-1 min-h-0"
        />
      </div>
    </div>
  );
}
