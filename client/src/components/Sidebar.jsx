import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  CalendarDays,
  Bike,
  Users,
  Receipt,
  Wrench,
  Fuel,
  UserCheck,
  Scale,
  BookOpen,
  Calendar,
  BarChart3,
  Settings,
  X,
  Grid2x2,
  Sun,
  Moon
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'rentals', label: 'Rentals', icon: CalendarDays },
  { id: 'bikes', label: 'Bikes Fleet', icon: Bike },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'fuel', label: 'Fuel Logs', icon: Fuel },
  { id: 'partners', label: 'Partners', icon: UserCheck },
  { id: 'settlements', label: 'Settlements', icon: Scale },
  { id: 'ledger', label: 'Ledger Flow', icon: BookOpen },
  { id: 'calendar', label: 'Rental Calendar', icon: Calendar },
  { id: 'reports', label: 'Financial Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings }
];

const desktopDockIds = ['dashboard', 'rentals', 'bikes', 'customers', 'expenses'];

export default function Sidebar({
  currentTab,
  onSelectTab,
  isMobileOpen,
  onCloseMobile,
  onOpenMobile,
  isSoloMode = false
}) {
  const { isDark, toggleTheme } = useTheme();
  const visibleNavItems = isSoloMode
    ? navItems.filter((item) => item.id !== 'settlements')
    : navItems;

  const dockItems = desktopDockIds
    .map((id) => visibleNavItems.find((item) => item.id === id))
    .filter(Boolean);

  const drawerContent = (
    <div
      className="flex flex-col h-full border-r border-brand-border backdrop-blur-2xl"
      style={{ background: 'var(--cb-surface)' }}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-brand-border">
        <div className="flex items-center gap-2.5">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center p-1.5 shrink-0 border"
            style={{
              background: isDark ? 'rgba(255,255,255,0.06)' : '#14171c',
              borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,23,28,0.2)'
            }}
          >
            <img src="/logo-x.png" alt="THROTTLEX" className="w-6 h-6 object-contain drop-shadow-[0_0_8px_rgba(255,85,0,0.45)]" />
          </span>
          <div className="leading-tight">
            <p className="font-display font-extrabold tracking-wider text-sm text-[var(--cb-text)]">
              THROTTLE<span className="text-brand-orange">X</span>
            </p>
            <p className="text-[10px] text-[var(--cb-faint)]">
              {isSoloMode ? 'Solo Owner Mode' : 'Fleet Operations'}
            </p>
          </div>
        </div>

        <button
          onClick={onCloseMobile}
          className="p-1.5 rounded-full text-slate-400 hover:text-[var(--cb-text)] hover:bg-[var(--cb-well)] transition-colors"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          All Modules
        </p>

        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all duration-200 active:scale-95"
              style={
                isActive
                  ? {
                      background: 'var(--cb-pill)',
                      color: 'var(--cb-on-pill)',
                      boxShadow: '0 6px 18px -6px rgba(255,85,0,0.45)'
                    }
                  : { color: 'var(--cb-muted)' }
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Footer Status */}
      <div className="p-3.5 m-3 rounded-2xl cb-pane">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          Fleet Systems Active
        </div>
        <p className="text-[11px] text-slate-400 mt-1">
          {isSoloMode
            ? 'Solo owner dashboard (100% ownership)'
            : 'Multi-partner rental & settlement engine'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Floating Corbel Pill Dock */}
      <div className="hidden lg:flex fixed left-4 top-0 bottom-0 z-40 items-center pointer-events-none">
        <nav
          aria-label="Primary Dock"
          className="pointer-events-auto flex flex-col items-center gap-1 rounded-full p-2 backdrop-blur-2xl"
          style={{
            background: 'var(--cb-dock)',
            color: 'var(--cb-on-dock)',
            boxShadow: 'inset 0 0 0 1px var(--cb-rim), 0 22px 44px -18px rgba(0,0,0,0.65)'
          }}
        >
          {dockItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentTab === item.id ||
              (item.id === 'bikes' && currentTab === 'bike-profile') ||
              (item.id === 'rentals' && currentTab === 'rental-detail');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className="cb-dock-btn"
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="cb-tipr">{item.label}</span>
              </button>
            );
          })}

          <span className="my-1 h-px w-6 bg-white/15" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onOpenMobile && onOpenMobile()}
            aria-label="All Pages"
            className="cb-dock-btn"
          >
            <Grid2x2 className="w-[18px] h-[18px]" />
            <span className="cb-tipr">All Pages</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            aria-current={currentTab === 'settings' ? 'page' : undefined}
            aria-label="Settings"
            className="cb-dock-btn"
          >
            <Settings className="w-[18px] h-[18px]" />
            <span className="cb-tipr">Settings</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="cb-dock-btn"
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            <span className="cb-tipr">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </nav>
      </div>

      {/* Slide-over Full Navigation Drawer via Portal (Never clipped on Web/Android) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isMobileOpen && (
              <div className="fixed inset-0 z-[120] flex">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 bg-black/65 backdrop-blur-sm"
                  onClick={onCloseMobile}
                />
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="relative w-72 max-w-[84vw] h-full z-10 shadow-2xl"
                >
                  {drawerContent}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
