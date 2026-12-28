import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  X,
  Bike,
  Users,
  Calendar,
  CalendarDays,
  Receipt,
  UserCheck,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  CornerDownLeft,
  LayoutDashboard,
  Wrench,
  Fuel,
  Scale,
  BookOpen,
  BarChart3,
  Settings,
  Plus
} from 'lucide-react';
import { api } from '../services/api';
import { formatINR } from '../utils/formatters';

const NAV_COMMANDS = [
  { id: 'nav-dashboard', label: 'Dashboard', icon: LayoutDashboard, tab: 'dashboard' },
  { id: 'nav-rentals', label: 'Rentals', icon: CalendarDays, tab: 'rentals' },
  { id: 'nav-bikes', label: 'Bikes Fleet', icon: Bike, tab: 'bikes' },
  { id: 'nav-customers', label: 'Customers', icon: Users, tab: 'customers' },
  { id: 'nav-expenses', label: 'Expenses', icon: Receipt, tab: 'expenses' },
  { id: 'nav-maintenance', label: 'Maintenance', icon: Wrench, tab: 'maintenance' },
  { id: 'nav-fuel', label: 'Fuel Logs', icon: Fuel, tab: 'fuel' },
  { id: 'nav-calendar', label: 'Rental Calendar', icon: Calendar, tab: 'calendar' },
  { id: 'nav-ledger', label: 'Ledger Flow', icon: BookOpen, tab: 'ledger' },
  { id: 'nav-reports', label: 'Financial Reports', icon: BarChart3, tab: 'reports' },
  { id: 'nav-partners', label: 'Partners', icon: UserCheck, tab: 'partners' },
  { id: 'nav-settlements', label: 'Settlements', icon: Scale, tab: 'settlements', multiOnly: true },
  { id: 'nav-settings', label: 'Settings', icon: Settings, tab: 'settings' }
];

const QUICK_ACTIONS = [
  { id: 'act-new-rental', label: 'New Rental', sub: 'Create booking', icon: Plus, action: 'new_rental' },
  { id: 'act-add-expense', label: 'Add Expense', sub: 'Log cost', icon: Receipt, action: 'add_expense' },
  { id: 'act-add-bike', label: 'Add Bike', sub: 'Add to fleet', icon: Bike, action: 'add_bike' },
  { id: 'act-add-customer', label: 'Add Customer', sub: 'New rider KYC', icon: Users, action: 'add_customer' },
  { id: 'act-add-fuel', label: 'Log Fuel', sub: 'Petrol entry', icon: Fuel, action: 'add_fuel' },
  { id: 'act-add-maint', label: 'Add Maintenance', sub: 'Service log', icon: Wrench, action: 'add_maintenance' }
];

export default function GlobalSearchModal({
  isOpen,
  onClose,
  onNavigate,
  onTriggerAction,
  isSoloMode = false
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ bikes: [], customers: [], rentals: [], expenses: [], partners: [] });
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults({ bikes: [], customers: [], rentals: [], expenses: [], partners: [] });
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setResults({ bikes: [], customers: [], rentals: [], expenses: [], partners: [] });
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api.globalSearch(query);
        setResults(
          res || { bikes: [], customers: [], rentals: [], expenses: [], partners: [] }
        );
      } catch (e) {
        console.error('Search error:', e);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  // Build unified flat list + grouped sections for clean keyboard navigation
  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = [];

    // Live DB results (when >= 2 chars)
    if (results.bikes?.length) {
      out.push({
        title: 'Bikes',
        items: results.bikes.map((b) => ({
          id: `bike-${b._id}`,
          label: b.name,
          sub: `${b.registrationNumber || ''} · ${formatINR(b.defaultDailyRate)}/day`,
          badge: b.status,
          icon: Bike,
          run: () => onNavigate('bikes', b._id)
        }))
      });
    }
    if (results.customers?.length) {
      out.push({
        title: 'Customers',
        items: results.customers.map((c) => ({
          id: `cust-${c._id}`,
          label: c.name,
          sub: `${c.phone || ''} · ${c.totalRentals || 0} trips`,
          badge: formatINR(c.totalSpent),
          icon: Users,
          run: () => onNavigate('customers', c._id)
        }))
      });
    }
    if (results.rentals?.length) {
      out.push({
        title: 'Rentals',
        items: results.rentals.map((r) => ({
          id: `rent-${r._id}`,
          label: `#${r.rentalNumber} · ${r.bike?.name || 'Bike'}`,
          sub: `${r.customer?.name || 'Customer'} · ${formatINR(r.totalAmount)}`,
          badge: r.status,
          icon: CalendarDays,
          run: () => onNavigate('rentals', r._id)
        }))
      });
    }
    if (results.expenses?.length) {
      out.push({
        title: 'Expenses',
        items: results.expenses.map((e) => ({
          id: `exp-${e._id}`,
          label: e.description,
          sub: `${e.category || 'expense'}${e.paidByPartner?.name ? ` · ${e.paidByPartner.name}` : ''}`,
          badge: `-${formatINR(e.amount)}`,
          icon: Receipt,
          danger: true,
          run: () => onNavigate('expenses')
        }))
      });
    }
    if (results.partners?.length) {
      out.push({
        title: 'Partners',
        items: results.partners.map((p) => ({
          id: `part-${p._id}`,
          label: p.name,
          sub: `${p.email || ''} · ${p.sharePercentage}% share`,
          icon: UserCheck,
          run: () => onNavigate('partners', p._id)
        }))
      });
    }

    // Navigation & Quick Actions (always filtered smoothly!)
    const navItems = NAV_COMMANDS.filter((n) => (!n.multiOnly || !isSoloMode))
      .filter((n) => !q || n.label.toLowerCase().includes(q));
    if (navItems.length) {
      out.push({
        title: 'Navigation',
        items: navItems.map((n) => ({
          id: n.id,
          label: n.label,
          icon: n.icon,
          run: () => onNavigate(n.tab)
        }))
      });
    }

    if (onTriggerAction) {
      const actionItems = QUICK_ACTIONS.filter(
        (a) => !q || a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q)
      );
      if (actionItems.length) {
        out.push({
          title: 'Quick Actions',
          items: actionItems.map((a) => ({
            id: a.id,
            label: a.label,
            sub: a.sub,
            icon: a.icon,
            run: () => onTriggerAction(a.action)
          }))
        });
      }
    }

    return out;
  }, [query, results, isSoloMode, onNavigate, onTriggerAction]);

  const flatItems = useMemo(
    () => sections.flatMap((s) => s.items),
    [sections]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query, flatItems.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (flatItems.length ? (prev + 1) % flatItems.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (flatItems.length ? (prev - 1 + flatItems.length) % flatItems.length : 0));
      } else if (e.key === 'Enter' && flatItems[activeIndex]) {
        e.preventDefault();
        flatItems[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, flatItems, activeIndex, onClose]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-cmd-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  let runningIndex = 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-16 px-3 sm:px-4 bg-black/45 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.75 }}
            className="liquid-glass-panel relative w-full max-w-[600px] rounded-[24px] overflow-hidden flex flex-col max-h-[82vh]"
            role="dialog"
            aria-modal="true"
            aria-label="Global Search"
          >
            {/* Top Liquid Glass Search Input Bar */}
            <div
              className="flex items-center gap-3 px-4 py-3.5 shrink-0 border-b"
              style={{ borderColor: 'var(--cb-line)' }}
            >
              <div className="liquid-glass-searchbar flex items-center gap-2.5 flex-1 min-w-0 px-3.5 h-11 rounded-full">
                <Search className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--cb-muted)' }} />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search bikes, riders, pages, actions..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="liquid-glass-native flex-1 min-w-0 bg-transparent border-0 outline-none focus:outline-none focus:ring-0 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-faint)]"
                />
                {query && (
                  <button
                    type="button"
                    data-no-liquid
                    onClick={() => {
                      setQuery('');
                      inputRef.current?.focus();
                    }}
                    className="p-1 rounded-full hover:bg-white/10 text-[var(--cb-muted)] hover:text-[var(--cb-text)] transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                data-no-liquid
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--cb-muted)] hover:text-[var(--cb-text)] hover:bg-[var(--cb-well)] transition-colors shrink-0"
                aria-label="Close search"
              >
                <X className="w-[18px] h-[18px]" />
              </button>
            </div>

            {/* Scrollable Command & Results List */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto overscroll-contain p-2.5 sm:p-3 space-y-3"
              style={{ scrollbarWidth: 'thin' }}
            >
              {loading && (
                <div className="py-6 text-center text-xs" style={{ color: 'var(--cb-muted)' }}>
                  Searching records...
                </div>
              )}

              {!loading && sections.length === 0 && (
                <div className="py-10 text-center text-sm" style={{ color: 'var(--cb-muted)' }}>
                  No results found for "{query}".
                </div>
              )}

              {sections.map((section, sIdx) => (
                <div
                  key={section.title}
                  className={sIdx > 0 ? 'pt-2.5 border-t' : ''}
                  style={sIdx > 0 ? { borderColor: 'var(--cb-line)' } : undefined}
                >
                  <p
                    className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide"
                    style={{ color: 'var(--cb-faint)' }}
                  >
                    {section.title}
                  </p>
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const idx = runningIndex++;
                      const isActive = idx === activeIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-no-liquid
                          data-cmd-idx={idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            item.run();
                            onClose();
                          }}
                          className="relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors"
                        >
                          {isActive && (
                            <motion.span
                              layoutId="cmd-active-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="liquid-glass-active-row absolute inset-0 rounded-xl pointer-events-none"
                            />
                          )}
                          <Icon
                            className="relative z-10 w-[18px] h-[18px] shrink-0"
                            style={{ color: isActive ? 'var(--cb-accent)' : 'var(--cb-muted)' }}
                          />
                          <div className="relative z-10 flex-1 min-w-0">
                            <p
                              className="text-[13.5px] font-medium truncate"
                              style={{ color: 'var(--cb-text)' }}
                            >
                              {item.label}
                            </p>
                            {item.sub && (
                              <p
                                className="text-[11px] truncate"
                                style={{ color: 'var(--cb-faint)' }}
                              >
                                {item.sub}
                              </p>
                            )}
                          </div>
                          {item.badge ? (
                            <span
                              className={`relative z-10 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0 border ${
                                item.danger
                                  ? 'text-rose-400 border-rose-500/30 bg-rose-500/10'
                                  : 'border-[var(--cb-line-2)] text-[var(--cb-muted)]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          ) : (
                            isActive && (
                              <ArrowRight
                                className="relative z-10 w-3.5 h-3.5 shrink-0"
                                style={{ color: 'var(--cb-muted)' }}
                              />
                            )
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Command Palette Footer Hints (matches 2nd reference image) */}
            <div
              className="hidden sm:flex items-center justify-between px-4 py-2.5 text-[11px] border-t shrink-0"
              style={{ borderColor: 'var(--cb-line)', color: 'var(--cb-muted)' }}
            >
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <kbd className="liquid-kbd"><ArrowUp className="w-3 h-3" /></kbd>
                  <kbd className="liquid-kbd"><ArrowDown className="w-3 h-3" /></kbd>
                  <span>to navigate</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <kbd className="liquid-kbd"><CornerDownLeft className="w-3 h-3" /></kbd>
                  <span>to select</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="liquid-kbd px-1.5 font-mono text-[10px]">esc</kbd>
                <span>to close</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
