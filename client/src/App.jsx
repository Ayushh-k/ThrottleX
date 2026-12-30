import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { LayoutDashboard, CalendarDays, Bike, Plus, Menu } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useAuth } from './context/AuthContext';
import { api } from './services/api';
import { initSheetDragToClose } from './utils/sheetDragToClose';

// Navigation & Components
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ThrottlexLoader from './components/ThrottlexLoader';
import { CorbelMesh } from './components/ui/corbel-primitives';
import GlobalSearchModal from './components/GlobalSearchModal';
import NotificationDrawer from './components/NotificationDrawer';
import QuickActionModal from './components/QuickActionModal';

// Modals
import NewRentalModal from './components/modals/NewRentalModal';
import ReturnBikeModal from './components/modals/ReturnBikeModal';
import RecordPaymentModal from './components/modals/RecordPaymentModal';
import AddExpenseModal from './components/modals/AddExpenseModal';
import AddBikeModal from './components/modals/AddBikeModal';
import AddCustomerModal from './components/modals/AddCustomerModal';
import RecordSettlementModal from './components/modals/RecordSettlementModal';
import AddFuelModal from './components/modals/AddFuelModal';
import AddMaintenanceModal from './components/modals/AddMaintenanceModal';

// Pages
import Dashboard from './pages/Dashboard';
import Rentals from './pages/Rentals';
import RentalDetail from './pages/RentalDetail';
import Bikes from './pages/Bikes';
import BikeProfile from './pages/BikeProfile';
import Customers from './pages/Customers';
import Expenses from './pages/Expenses';
import Maintenance from './pages/Maintenance';
import FuelPage from './pages/Fuel';
import Partners from './pages/Partners';
import Settlements from './pages/Settlements';
import Ledger from './pages/Ledger';
import RentalCalendar from './pages/Calendar';
import Reports from './pages/Reports';
import SettingsPage from './pages/Settings';
import Login from './pages/Login';

export default function App() {
  const { isAuthenticated, loading, user } = useAuth();

  // Navigation State
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedBikeId, setSelectedBikeId] = useState(null);
  const [selectedRentalId, setSelectedRentalId] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Global Refresh Key to trigger reactive silent background re-fetch
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = (forceClear = false) => {
    // Selective invalidation already runs inside api.js on every mutation
    if (forceClear === true && api.clearCache) api.clearCache();
    setRefreshKey((prev) => prev + 1);
  };

  // Per-tab scroll position preservation for native-app feel on Keep-Alive tabs
  const mainRef = useRef(null);
  const scrollPositionsRef = useRef({});
  const prevTabRef = useRef(currentTab);
  const lastHiddenAtRef = useRef(0);

  useEffect(() => {
    const prevTab = prevTabRef.current;
    const container = mainRef.current;
    if (container && prevTab !== currentTab) {
      scrollPositionsRef.current[prevTab] = container.scrollTop;
      const savedTop = scrollPositionsRef.current[currentTab] ?? 0;
      requestAnimationFrame(() => {
        if (mainRef.current) mainRef.current.scrollTop = savedTop;
      });
      prevTabRef.current = currentTab;
    }
  }, [currentTab]);

  // Silent background data sync when user returns after being away > 60s
  useEffect(() => {
    if (!isAuthenticated) return;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        lastHiddenAtRef.current = Date.now();
      } else if (
        document.visibilityState === 'visible' &&
        lastHiddenAtRef.current > 0 &&
        Date.now() - lastHiddenAtRef.current > 60 * 1000
      ) {
        lastHiddenAtRef.current = 0;
        setRefreshKey((prev) => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [isAuthenticated]);

  // Visited tabs tracker for instant 0ms tab switching and back-navigation (Keep-Alive)
  const [visitedTabs, setVisitedTabs] = useState(() => new Set(['dashboard']));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(currentTab)) return prev;
      const next = new Set(prev);
      next.add(currentTab);
      return next;
    });
  }, [currentTab]);

  // Modal Visibility States
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);

  // Specific Action Modals
  const [isNewRentalOpen, setIsNewRentalOpen] = useState(false);
  const [rentalPreselectedBikeId, setRentalPreselectedBikeId] = useState(null);

  const [isReturnBikeOpen, setIsReturnBikeOpen] = useState(false);
  const [returnTargetRental, setReturnTargetRental] = useState(null);

  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [paymentTargetRental, setPaymentTargetRental] = useState(null);

  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expensePreselectedBikeId, setExpensePreselectedBikeId] = useState(null);

  const [isAddBikeOpen, setIsAddBikeOpen] = useState(false);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);

  const [isRecordSettlementOpen, setIsRecordSettlementOpen] = useState(false);
  const [prefilledSettlementRec, setPrefilledSettlementRec] = useState(null);

  const [isAddFuelOpen, setIsAddFuelOpen] = useState(false);
  const [fuelPreselectedBikeId, setFuelPreselectedBikeId] = useState(null);

  const [isAddMaintenanceOpen, setIsAddMaintenanceOpen] = useState(false);
  const [maintPreselectedBikeId, setMaintPreselectedBikeId] = useState(null);

  // Partner Quick Balance & Automatic Solo Mode
  const [partnerBalance, setPartnerBalance] = useState(null);
  const [isSoloMode, setIsSoloMode] = useState(false);
  const [initialPartnersDone, setInitialPartnersDone] = useState(false);
  const [initialDashboardDone, setInitialDashboardDone] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      api.getPartners()
        .then((res) => {
          const activeList = res?.partners || [];
          const solo = res?.isSoloMode ?? activeList.length <= 1;
          setIsSoloMode(solo);

          if (activeList.length && user) {
            const myBal = activeList.find(
              (p) => (p.email && p.email.toLowerCase() === user.email?.toLowerCase()) ||
                     (p.name && p.name.toLowerCase() === user.name?.toLowerCase())
            );
            setPartnerBalance(solo ? null : (myBal || null));
          } else {
            setPartnerBalance(null);
          }
        })
        .catch(() => {})
        .finally(() => setInitialPartnersDone(true));
    }
  }, [isAuthenticated, user, refreshKey]);

  // Navigation state ref for Capacitor native back button listener
  const navStateRef = useRef({
    isMobileSidebarOpen,
    isSearchOpen,
    isNotificationsOpen,
    isQuickActionOpen,
    isNewRentalOpen,
    isReturnBikeOpen,
    isRecordPaymentOpen,
    isAddExpenseOpen,
    isAddBikeOpen,
    isAddCustomerOpen,
    isRecordSettlementOpen,
    isAddFuelOpen,
    isAddMaintenanceOpen,
    currentTab,
    selectedBikeId,
    selectedRentalId,
  });

  useEffect(() => {
    navStateRef.current = {
      isMobileSidebarOpen,
      isSearchOpen,
      isNotificationsOpen,
      isQuickActionOpen,
      isNewRentalOpen,
      isReturnBikeOpen,
      isRecordPaymentOpen,
      isAddExpenseOpen,
      isAddBikeOpen,
      isAddCustomerOpen,
      isRecordSettlementOpen,
      isAddFuelOpen,
      isAddMaintenanceOpen,
      currentTab,
      selectedBikeId,
      selectedRentalId,
    };
  }, [
    isMobileSidebarOpen,
    isSearchOpen,
    isNotificationsOpen,
    isQuickActionOpen,
    isNewRentalOpen,
    isReturnBikeOpen,
    isRecordPaymentOpen,
    isAddExpenseOpen,
    isAddBikeOpen,
    isAddCustomerOpen,
    isRecordSettlementOpen,
    isAddFuelOpen,
    isAddMaintenanceOpen,
    currentTab,
    selectedBikeId,
    selectedRentalId,
  ]);

  // Native Android Capacitor Setup (Status Bar & Hardware Back Button)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // Set Status Bar to dark matching THROTTLEX theme
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#080A0F' }).catch(() => {});

    // Listen to Android hardware back button
    let backListener = null;
    const setupBackListener = async () => {
      backListener = await CapApp.addListener('backButton', () => {
        const s = navStateRef.current;

        // 1. Close mobile sidebar if open
        if (s.isMobileSidebarOpen) {
          setIsMobileSidebarOpen(false);
          return;
        }
        // 2. Close modals if any are open
        if (s.isSearchOpen) {
          setIsSearchOpen(false);
          return;
        }
        if (s.isNotificationsOpen) {
          setIsNotificationsOpen(false);
          return;
        }
        if (s.isQuickActionOpen) {
          setIsQuickActionOpen(false);
          return;
        }
        if (s.isNewRentalOpen) {
          setIsNewRentalOpen(false);
          return;
        }
        if (s.isReturnBikeOpen) {
          setIsReturnBikeOpen(false);
          return;
        }
        if (s.isRecordPaymentOpen) {
          setIsRecordPaymentOpen(false);
          return;
        }
        if (s.isAddExpenseOpen) {
          setIsAddExpenseOpen(false);
          return;
        }
        if (s.isAddBikeOpen) {
          setIsAddBikeOpen(false);
          return;
        }
        if (s.isAddCustomerOpen) {
          setIsAddCustomerOpen(false);
          return;
        }
        if (s.isRecordSettlementOpen) {
          setIsRecordSettlementOpen(false);
          return;
        }
        if (s.isAddFuelOpen) {
          setIsAddFuelOpen(false);
          return;
        }
        if (s.isAddMaintenanceOpen) {
          setIsAddMaintenanceOpen(false);
          return;
        }

        // 3. Sub-views back to parent tab
        if (s.currentTab === 'bike-profile') {
          setSelectedBikeId(null);
          setCurrentTab('bikes');
          return;
        }
        if (s.currentTab === 'rental-detail') {
          setSelectedRentalId(null);
          setCurrentTab('rentals');
          return;
        }

        // 4. Other tabs back to dashboard
        if (s.currentTab !== 'dashboard') {
          setCurrentTab('dashboard');
          return;
        }

        // 5. At root dashboard with nothing open -> exit app
        CapApp.exitApp();
      });
    };

    setupBackListener();

    return () => {
      if (backListener && backListener.remove) {
        backListener.remove();
      }
    };
  }, []);

  // Keyboard shortcut Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Global mobile drag-down-to-close gesture for all bottom-sheet modals/forms
  useEffect(() => initSheetDragToClose(), []);

  // Universal action dispatcher
  const handleTriggerAction = (actionId, payload = null) => {
    if (actionId === 'new_rental') {
      setRentalPreselectedBikeId(null);
      setIsNewRentalOpen(true);
    } else if (actionId === 'new_rental_for_bike') {
      setRentalPreselectedBikeId(payload);
      setIsNewRentalOpen(true);
    } else if (actionId === 'add_expense') {
      setExpensePreselectedBikeId(null);
      setIsAddExpenseOpen(true);
    } else if (actionId === 'add_expense_for_bike') {
      setExpensePreselectedBikeId(payload);
      setIsAddExpenseOpen(true);
    } else if (actionId === 'add_bike') {
      setIsAddBikeOpen(true);
    } else if (actionId === 'add_customer') {
      setIsAddCustomerOpen(true);
    } else if (actionId === 'record_payment') {
      // Open rentals page or show payment modal
      setCurrentTab('rentals');
    } else if (actionId === 'record_payment_for_rental') {
      setPaymentTargetRental(payload);
      setIsRecordPaymentOpen(true);
    } else if (actionId === 'return_bike') {
      setReturnTargetRental(payload);
      setIsReturnBikeOpen(true);
    } else if (actionId === 'record_settlement') {
      setPrefilledSettlementRec(payload);
      setIsRecordSettlementOpen(true);
    } else if (actionId === 'add_fuel' || actionId === 'add_fuel_for_bike') {
      setFuelPreselectedBikeId(payload);
      setIsAddFuelOpen(true);
    } else if (actionId === 'add_maintenance' || actionId === 'add_maintenance_for_bike') {
      setMaintPreselectedBikeId(payload);
      setIsAddMaintenanceOpen(true);
    }
  };

  const handleNavigate = (tab, id = null) => {
    if (tab === 'bike-profile' && id) {
      setSelectedBikeId(id);
      setCurrentTab('bike-profile');
    } else if (tab === 'bikes' && id) {
      setSelectedBikeId(id);
      setCurrentTab('bike-profile');
    } else if (tab === 'rental-detail' && id) {
      setSelectedRentalId(id);
      setCurrentTab('rental-detail');
    } else if (tab === 'rentals' && id) {
      setSelectedRentalId(id);
      setCurrentTab('rental-detail');
    } else {
      setCurrentTab(tab);
    }
  };

  // App startup readiness: real auth + initial screen data finished (zero fake timers)
  const appReady = !loading && (!isAuthenticated || (initialPartnersDone && initialDashboardDone));

  return (
    <>
      <ThrottlexLoader ready={appReady} />
      {loading ? (
        <div className="min-h-screen w-full" style={{ backgroundColor: '#050505' }} />
      ) : !isAuthenticated ? (
        <Login />
      ) : (
    <div className="relative isolate h-screen w-full flex bg-brand-dark text-[var(--cb-text)] font-sans overflow-hidden">
      <CorbelMesh />
      {/* Desktop Floating Pill Dock + Full Slide-over Drawer */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          if (tab === 'bikes') setSelectedBikeId(null);
          if (tab === 'rentals') setSelectedRentalId(null);
          setCurrentTab(tab);
        }}
        isMobileOpen={isMobileSidebarOpen}
        onOpenMobile={() => setIsMobileSidebarOpen(true)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isSoloMode={isSoloMode}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Corbel Glass Top Header */}
        <Navbar
          currentTab={currentTab}
          onSelectTab={(tab) => {
            if (tab === 'bikes') setSelectedBikeId(null);
            if (tab === 'rentals') setSelectedRentalId(null);
            setCurrentTab(tab);
          }}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenQuickAction={() => setIsQuickActionOpen(true)}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(true)}
          partnerBalance={partnerBalance}
        />

        {/* Dynamic Page Routing with True Keep-Alive for Instant 0ms Back Navigation */}
        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-6 lg:pl-24 lg:pr-7 lg:py-6 max-w-[100rem] w-full mx-auto pb-28 lg:pb-10"
        >
          <div>
            {visitedTabs.has('dashboard') && (
              <div className={currentTab === 'dashboard' ? 'block animate-page-enter' : 'hidden'}>
                <Dashboard
                  onNavigate={handleNavigate}
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                  isSoloMode={isSoloMode}
                  onInitialLoadDone={() => setInitialDashboardDone(true)}
                />
              </div>
            )}

            {visitedTabs.has('bikes') && (
              <div className={currentTab === 'bikes' ? 'block animate-page-enter' : 'hidden'}>
                <Bikes
                  onNavigate={handleNavigate}
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {currentTab === 'bike-profile' && (
              <div className="animate-page-enter">
                <BikeProfile
                  bikeId={selectedBikeId}
                  onBack={() => setCurrentTab('bikes')}
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('rentals') && (
              <div className={currentTab === 'rentals' ? 'block animate-page-enter' : 'hidden'}>
                <Rentals
                  onNavigate={handleNavigate}
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {currentTab === 'rental-detail' && (
              <div className="animate-page-enter">
                <RentalDetail
                  rentalId={selectedRentalId}
                  onBack={() => setCurrentTab('rentals')}
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('customers') && (
              <div className={currentTab === 'customers' ? 'block animate-page-enter' : 'hidden'}>
                <Customers
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('expenses') && (
              <div className={currentTab === 'expenses' ? 'block animate-page-enter' : 'hidden'}>
                <Expenses
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('maintenance') && (
              <div className={currentTab === 'maintenance' ? 'block animate-page-enter' : 'hidden'}>
                <Maintenance
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('fuel') && (
              <div className={currentTab === 'fuel' ? 'block animate-page-enter' : 'hidden'}>
                <FuelPage
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('partners') && (
              <div className={currentTab === 'partners' ? 'block animate-page-enter' : 'hidden'}>
                <Partners
                  onNavigate={handleNavigate}
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                  onPartnersChange={triggerRefresh}
                />
              </div>
            )}

            {visitedTabs.has('settlements') && (
              <div className={currentTab === 'settlements' ? 'block animate-page-enter' : 'hidden'}>
                <Settlements
                  onNavigate={handleNavigate}
                  onTriggerAction={handleTriggerAction}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('ledger') && (
              <div className={currentTab === 'ledger' ? 'block animate-page-enter' : 'hidden'}>
                <Ledger refreshKey={refreshKey} />
              </div>
            )}

            {visitedTabs.has('calendar') && (
              <div className={currentTab === 'calendar' ? 'block animate-page-enter' : 'hidden'}>
                <RentalCalendar
                  onNavigate={handleNavigate}
                  refreshKey={refreshKey}
                />
              </div>
            )}

            {visitedTabs.has('reports') && (
              <div className={currentTab === 'reports' ? 'block animate-page-enter' : 'hidden'}>
                <Reports refreshKey={refreshKey} />
              </div>
            )}

            {visitedTabs.has('settings') && (
              <div className={currentTab === 'settings' ? 'block animate-page-enter' : 'hidden'}>
                <SettingsPage refreshKey={refreshKey} />
              </div>
            )}
          </div>
        </main>

        {/* Mobile Floating iOS Liquid Glass Capsule Dock */}
        <div className="lg:hidden fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 pointer-events-none">
          <nav
            aria-label="Mobile Navigation"
            className="mobile-liquid-capsule pointer-events-auto relative flex items-center gap-1 rounded-full p-1.5"
          >
            {[
              {
                id: 'dashboard',
                label: 'Dashboard',
                icon: LayoutDashboard,
                active: currentTab === 'dashboard',
                onClick: () => setCurrentTab('dashboard')
              },
              {
                id: 'rentals',
                label: 'Rentals',
                icon: CalendarDays,
                active: currentTab === 'rentals' || currentTab === 'rental-detail',
                onClick: () => {
                  setSelectedRentalId(null);
                  setCurrentTab('rentals');
                }
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-no-liquid
                  onClick={item.onClick}
                  aria-label={item.label}
                  aria-current={item.active ? 'page' : undefined}
                  className="mobile-liquid-item relative w-12 h-11 rounded-full flex items-center justify-center transition-colors"
                >
                  {item.active && (
                    <motion.span
                      layoutId="mobile-liquid-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.72 }}
                      className="mobile-liquid-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <motion.span
                    animate={{ scale: item.active ? 1.12 : 1 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 26 }}
                    className="relative z-10 flex items-center justify-center"
                    style={{ color: item.active ? 'var(--cb-accent)' : 'var(--cb-muted)' }}
                  >
                    <Icon className="w-[19px] h-[19px]" />
                  </motion.span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setIsQuickActionOpen(true)}
              className="mx-1 w-12 h-11 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white flex items-center justify-center active:scale-90 transition-transform shrink-0"
              aria-label="Quick Actions"
            >
              <Plus className="w-5 h-5 stroke-[2.75]" />
            </button>

            {[
              {
                id: 'bikes',
                label: 'Bikes',
                icon: Bike,
                active: currentTab === 'bikes' || currentTab === 'bike-profile',
                onClick: () => {
                  setSelectedBikeId(null);
                  setCurrentTab('bikes');
                }
              },
              {
                id: 'more',
                label: 'More pages',
                icon: Menu,
                active: isMobileSidebarOpen,
                onClick: () => setIsMobileSidebarOpen(true)
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-no-liquid
                  onClick={item.onClick}
                  aria-label={item.label}
                  aria-current={item.active ? 'page' : undefined}
                  className="mobile-liquid-item relative w-12 h-11 rounded-full flex items-center justify-center transition-colors"
                >
                  {item.active && (
                    <motion.span
                      layoutId="mobile-liquid-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.72 }}
                      className="mobile-liquid-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <motion.span
                    animate={{ scale: item.active ? 1.12 : 1 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 26 }}
                    className="relative z-10 flex items-center justify-center"
                    style={{ color: item.active ? 'var(--cb-accent)' : 'var(--cb-muted)' }}
                  >
                    <Icon className="w-[19px] h-[19px]" />
                  </motion.span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Global Modals */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleNavigate}
        onTriggerAction={handleTriggerAction}
        isSoloMode={isSoloMode}
      />

      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onNavigate={handleNavigate}
      />

      <QuickActionModal
        isOpen={isQuickActionOpen}
        onClose={() => setIsQuickActionOpen(false)}
        onSelectAction={handleTriggerAction}
        isSoloMode={isSoloMode}
      />

      {/* Action Modals */}
      <NewRentalModal
        isOpen={isNewRentalOpen}
        onClose={() => {
          setIsNewRentalOpen(false);
          setRentalPreselectedBikeId(null);
        }}
        onSuccess={() => {
          triggerRefresh();
        }}
        preselectedBikeId={rentalPreselectedBikeId}
      />

      <ReturnBikeModal
        isOpen={isReturnBikeOpen}
        onClose={() => {
          setIsReturnBikeOpen(false);
          setReturnTargetRental(null);
        }}
        rental={returnTargetRental}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => {
          setIsRecordPaymentOpen(false);
          setPaymentTargetRental(null);
        }}
        rental={paymentTargetRental}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => {
          setIsAddExpenseOpen(false);
          setExpensePreselectedBikeId(null);
        }}
        preselectedBikeId={expensePreselectedBikeId}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <AddBikeModal
        isOpen={isAddBikeOpen}
        onClose={() => setIsAddBikeOpen(false)}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <AddCustomerModal
        isOpen={isAddCustomerOpen}
        onClose={() => setIsAddCustomerOpen(false)}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <RecordSettlementModal
        isOpen={isRecordSettlementOpen}
        onClose={() => {
          setIsRecordSettlementOpen(false);
          setPrefilledSettlementRec(null);
        }}
        prefilledRecommendation={prefilledSettlementRec}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <AddFuelModal
        isOpen={isAddFuelOpen}
        onClose={() => {
          setIsAddFuelOpen(false);
          setFuelPreselectedBikeId(null);
        }}
        preselectedBikeId={fuelPreselectedBikeId}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <AddMaintenanceModal
        isOpen={isAddMaintenanceOpen}
        onClose={() => {
          setIsAddMaintenanceOpen(false);
          setMaintPreselectedBikeId(null);
        }}
        preselectedBikeId={maintPreselectedBikeId}
        onSuccess={() => {
          triggerRefresh();
        }}
      />
    </div>
      )}
    </>
  );
}
