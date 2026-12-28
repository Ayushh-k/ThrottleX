import React, { useState } from 'react';
import {
  Search,
  Plus,
  Bell,
  Sun,
  Moon,
  LogOut,
  Menu,
  Scale,
  Grid2x2,
  Camera,
  UserCog
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import { formatINR } from '../utils/formatters';
import { CorbelPillTabs } from './ui/corbel-primitives';
import { LiquidButton } from './ui/liquid-glass-button';
import EditProfileModal from './modals/EditProfileModal';

const HEADER_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'rentals', label: 'Rentals' },
  { id: 'bikes', label: 'Fleet' },
  { id: 'customers', label: 'Customers' },
  { id: 'expenses', label: 'Expenses' }
];

export default function Navbar({
  currentTab = 'dashboard',
  onSelectTab,
  onOpenSearch,
  onOpenQuickAction,
  onOpenNotifications,
  onToggleMobileSidebar,
  partnerBalance = null
}) {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const { unreadCount } = useNotifications();
  const [profileOpen, setProfileOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [autoOpenPhotoPicker, setAutoOpenPhotoPicker] = useState(false);

  const activePillTab =
    currentTab === 'bike-profile'
      ? 'bikes'
      : currentTab === 'rental-detail'
      ? 'rentals'
      : HEADER_TABS.some((t) => t.id === currentTab)
      ? currentTab
      : null;

  return (
    <header className="shrink-0 sticky top-0 z-30 h-16 w-full px-3 sm:px-5 lg:pl-24 lg:pr-7 flex items-center justify-between gap-2 min-w-0 backdrop-blur-md">
      {/* Left: Brand Pill + Mobile Menu */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 rounded-full text-slate-400 hover:text-[var(--cb-text)] shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center active:scale-95 transition-all"
          style={{
            background: 'var(--cb-glass)',
            boxShadow: 'inset 0 0 0 1px var(--cb-rim)'
          }}
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab && onSelectTab('dashboard')}
          className="hidden sm:inline-flex items-center gap-2.5 shrink-0 text-left group"
        >
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center p-1.5 border transition-transform group-hover:scale-105"
            style={{
              background: isDark ? 'rgba(255,255,255,0.06)' : '#14171c',
              borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,23,28,0.2)'
            }}
          >
            <img src="/logo-x.png" alt="THROTTLEX" className="w-6 h-6 object-contain drop-shadow-[0_0_8px_rgba(255,85,0,0.45)]" />
          </span>
          <span className="leading-tight hidden xl:block">
            <b className="font-display font-extrabold text-sm tracking-wider block text-[var(--cb-text)]">
              THROTTLE<span className="text-brand-orange">X</span>
            </b>
            <small className="text-[10px] text-[var(--cb-faint)] uppercase tracking-[0.2em]">
              Own The Road
            </small>
          </span>
        </button>

        {/* Mobile Brand Logo */}
        <button
          type="button"
          onClick={() => onSelectTab && onSelectTab('dashboard')}
          className="sm:hidden w-9 h-9 rounded-xl flex items-center justify-center p-1.5 border shrink-0"
          style={{
            background: isDark ? 'rgba(255,255,255,0.06)' : '#14171c',
            borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,23,28,0.2)'
          }}
          aria-label="THROTTLEX Home"
        >
          <img src="/logo-x.png" alt="THROTTLEX" className="w-5 h-5 object-contain" />
        </button>

        {/* Mobile Search Pill (Liquid Glass) */}
        <button
          type="button"
          data-no-liquid
          onClick={onOpenSearch}
          className="liquid-glass-searchbar sm:hidden flex-1 min-w-0 flex items-center gap-2 px-3.5 rounded-full text-xs h-9 max-w-[190px] transition-transform active:scale-95"
          style={{ color: 'var(--cb-muted)' }}
        >
          <Search className="w-4 h-4 text-brand-orange shrink-0" />
          <span className="truncate text-left">Search...</span>
        </button>
      </div>

      {/* Center: Corbel Sliding Pill Tabs (Desktop) */}
      <div className="hidden lg:flex items-center gap-2 min-w-0">
        {onSelectTab && (
          <CorbelPillTabs
            items={HEADER_TABS}
            value={activePillTab}
            onSelect={onSelectTab}
          />
        )}
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-slate-400 hover:text-[var(--cb-text)] transition-colors"
          style={{
            background: 'var(--cb-glass)',
            boxShadow: 'inset 0 0 0 1px var(--cb-rim)'
          }}
          title="Open all pages"
        >
          <Grid2x2 className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">More</span>
        </button>
      </div>

      {/* Right: Search, Balance, Quick Action, Theme, Notifications, Avatar */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Desktop Search Pill (Liquid Glass) */}
        <button
          type="button"
          data-no-liquid
          onClick={onOpenSearch}
          className="liquid-glass-searchbar hidden sm:flex items-center gap-2 px-3.5 h-9 rounded-full text-xs transition-all hover:scale-[1.02] active:scale-95"
          style={{ color: 'var(--cb-muted)' }}
          title="Search bikes, riders, rentals (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-brand-orange shrink-0" />
          <span className="hidden xl:inline">Search...</span>
        </button>

        {/* Partner Balance Pill (Multi-partner only) */}
        {partnerBalance && (
          <div
            title="Your current net balance in the business"
            className={`hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
              partnerBalance.balance > 0
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : partnerBalance.balance < 0
                ? 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>
              {partnerBalance.balance > 0
                ? `+${formatINR(partnerBalance.balance)}`
                : partnerBalance.balance < 0
                ? `-${formatINR(Math.abs(partnerBalance.balance))}`
                : 'Settled'}
            </span>
          </div>
        )}

        {/* Quick Action Pill (Desktop - Liquid Glass) */}
        <LiquidButton
          type="button"
          variant="accent"
          size="default"
          onClick={onOpenQuickAction}
          className="hidden sm:inline-flex font-bold shrink-0 px-3.5"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden md:inline">Action</span>
        </LiquidButton>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
          className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-[var(--cb-text)] transition-colors shrink-0"
          style={{
            background: 'var(--cb-glass)',
            boxShadow: 'inset 0 0 0 1px var(--cb-rim)'
          }}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-500" />}
        </button>

        {/* Notifications Bell */}
        <button
          onClick={onOpenNotifications}
          className="relative w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-[var(--cb-text)] transition-colors shrink-0"
          style={{
            background: 'var(--cb-glass)',
            boxShadow: 'inset 0 0 0 1px var(--cb-rim)'
          }}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-orange text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* User Profile */}
        <div className="relative shrink-0">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center p-0.5 rounded-full transition-colors"
            style={{
              background: 'var(--cb-glass)',
              boxShadow: 'inset 0 0 0 1px var(--cb-rim)'
            }}
          >
            <img
              src={
                user?.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              }
              alt={user?.name || 'User'}
              className="w-8 h-8 rounded-full object-cover"
            />
          </button>

          {profileOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
              <div
                className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-1.5rem)] border border-brand-border rounded-2xl p-3 z-50 backdrop-blur-2xl"
                style={{
                  background: 'var(--cb-float)',
                  boxShadow: 'var(--cb-shadow-pop)'
                }}
              >
                <div className="px-3 py-2.5 border-b border-brand-border/60">
                  <p className="text-sm font-bold text-[var(--cb-text)] truncate">{user?.name || 'Ayush'}</p>
                  <p className="text-xs text-[var(--cb-faint)] truncate mt-0.5">
                    {user?.email || 'owner@throttlex.com'}
                  </p>
                  <span className="inline-block mt-2 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-brand-orange/15 text-brand-orange border border-brand-orange/30">
                    {user?.role === 'owner' ? 'Owner / Admin' : 'Partner'}
                  </span>
                </div>

                <div className="py-2 space-y-1 border-b border-brand-border/60">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setAutoOpenPhotoPicker(true);
                      setEditProfileOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--cb-text)] hover:bg-[var(--cb-well)] transition-colors"
                  >
                    <Camera className="w-4 h-4 text-brand-orange shrink-0" />
                    <span>{user?.avatar ? 'Change Profile Photo' : 'Add Profile Photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setAutoOpenPhotoPicker(false);
                      setEditProfileOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--cb-text)] hover:bg-[var(--cb-well)] transition-colors"
                  >
                    <UserCog className="w-4 h-4 text-sky-500 shrink-0" />
                    <span>Edit Profile</span>
                  </button>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-bold text-rose-500 hover:text-white bg-rose-500/10 hover:bg-rose-500 transition-all rounded-xl border border-rose-500/20 text-center"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <EditProfileModal
        isOpen={editProfileOpen}
        autoOpenPicker={autoOpenPhotoPicker}
        onClose={() => {
          setEditProfileOpen(false);
          setAutoOpenPhotoPicker(false);
        }}
      />
    </header>
  );
}
