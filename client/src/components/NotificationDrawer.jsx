import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { LiveNotificationFeed } from './ui/live-notification-feed';

function relativeTime(dateStr) {
  if (!dateStr) return 'now';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const min = Math.max(0, Math.floor(diffMs / 60000));
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.floor(hr / 24)}d`;
}

function extractAmount(text) {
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

  if (n.type === 'payment_pending' || n.type === 'settlement_due') {
    const amt = extractAmount(n.message);
    if (amt) {
      return {
        ...base,
        kind: 'payment',
        app: n.type === 'settlement_due' ? 'Settlement' : 'Payments',
        accent: n.severity === 'urgent' ? '#f43f5e' : '#10b981',
        amount: amt,
        currency: 'INR',
        locale: 'en-IN'
      };
    }
  }

  if (n.type === 'rental_due') {
    const isoDate = n.createdAt ? new Date(n.createdAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    return {
      ...base,
      kind: 'calendar',
      app: 'Rentals',
      accent: n.severity === 'urgent' ? '#f43f5e' : '#ff6a1a',
      date: isoDate,
      locale: 'en-IN'
    };
  }

  if (n.type === 'service_due' || n.type === 'insurance_due') {
    return {
      ...base,
      kind: 'delivery',
      app: n.type === 'service_due' ? 'Maintenance' : 'Insurance',
      accent: n.severity === 'urgent' ? '#f43f5e' : '#f59e0b',
      steps: ['Logged', 'Due Soon', 'Overdue'],
      step: n.severity === 'urgent' ? 2 : 1
    };
  }

  return {
    ...base,
    kind: 'message',
    app: 'Fleet',
    accent: n.severity === 'urgent' ? '#f43f5e' : '#3b82f6',
    from: 'ThrottleX',
    text: n.message || n.title || 'System update'
  };
}

export default function NotificationDrawer({ isOpen, onClose, onNavigate }) {
  const { notifications, markAsRead, markAllAsRead } = useNotifications();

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
    if (n.link) {
      if (n.link.startsWith('/rentals/')) {
        onNavigate('rental-detail', n.link.split('/')[2]);
      } else if (n.link.startsWith('/bikes/')) {
        onNavigate('bike-profile', n.link.split('/')[2]);
      } else if (n.link === '/settlements') {
        onNavigate('settlements');
      } else if (n.link === '/rentals') {
        onNavigate('rentals');
      } else if (n.link === '/bikes') {
        onNavigate('bikes');
      }
      onClose();
    }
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
        <div className="flex items-center justify-between px-2 pb-3">
          <div>
            <h3 className="font-bold text-sm text-[var(--cb-text)]">Activity Feed</h3>
            <p className="text-[11px] text-[var(--cb-faint)]">
              Live rental, payment, and maintenance alerts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center border border-brand-border text-[var(--cb-muted)] hover:text-[var(--cb-text)] transition-colors"
            style={{ background: 'var(--cb-glass)' }}
            aria-label="Close notifications"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <LiveNotificationFeed
          items={liveItems}
          title="Notifications"
          height="calc(100svh - 10.5rem)"
          onOpen={(id) => openNotification(id)}
          onAction={(id) => openNotification(id)}
          onDismiss={(id) => {
            const n = byId.get(id);
            if (n && !n.isRead) markAsRead(n._id);
          }}
          onReadAll={() => markAllAsRead()}
          className="flex-1 min-h-0"
        />
      </div>
    </div>
  );
}
