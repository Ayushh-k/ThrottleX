import React from 'react';

const STATUS_STYLES = {
  available: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  rented: 'bg-brand-orange/10 text-brand-orange border-brand-orange/20',
  maintenance: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  inactive: 'bg-white/5 text-slate-400 border-brand-border',
  upcoming: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  active: 'bg-brand-orange/10 text-brand-orange border-brand-orange/20',
  returned: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  overdue: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
  cancelled: 'bg-white/5 text-slate-400 border-brand-border',
  paid: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  partial: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  pending: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  settled: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  receivable: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  payable: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  verified: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  risk: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  blocked: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
};

const LABELS = {
  available: 'Available',
  rented: 'On Road',
  maintenance: 'Service',
  inactive: 'Inactive',
  upcoming: 'Upcoming',
  active: 'Active',
  returned: 'Returned',
  completed: 'Completed',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
  paid: 'Paid',
  partial: 'Partial',
  pending: 'Pending',
  settled: 'Settled',
  receivable: 'Receivable',
  payable: 'Payable',
  verified: 'Verified',
  risk: 'High Risk',
  blocked: 'Blocked'
};

export default function StatusBadge({ status, label }) {
  const key = (status || 'inactive').toLowerCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.inactive;
  const text = label || LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1);

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${style}`}
    >
      {text}
    </span>
  );
}
