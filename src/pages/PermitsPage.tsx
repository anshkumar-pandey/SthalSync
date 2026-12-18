import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { LeftNavRail } from '@/components/layout/LeftNavRail';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { MaterialIcon } from '@/components/MaterialIcon';
import {
  NotificationsPopover,
  PermitWalletModal,
  SettingsModal,
  ToastBanner,
} from '@/components/Overlays';
import { ActivePermitCard } from '@/components/permits/ActivePermitCard';
import { PermitApplicationHistory } from '@/components/permits/PermitApplicationHistory';
import { PermitCategoryCard } from '@/components/permits/PermitCategoryCard';
import { PermitDetailsPanel } from '@/components/permits/PermitDetailsPanel';
import { PermitOverviewCards } from '@/components/permits/PermitOverviewCards';
import { PermitRenewalModal } from '@/components/permits/PermitRenewalModal';
import { useParking } from '@/context/ParkingContext';
import { useTheme } from '@/context/ThemeContext';
import {
  DEMO_PERMIT_CATEGORIES,
  DEMO_PERMIT_HISTORY,
  DEMO_PERMIT_RECORDS,
} from '@/data/demoPermits';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { VehicleMode } from '@/types/parking';
import type {
  DemoPermitRecord,
  PermitCategory,
  PermitDemoState,
} from '@/types/permit';
import { cn } from '@/utils/cn';

const VEHICLES: Array<{ id: VehicleMode; label: string; iconName: string }> = [
  { id: 'car', label: '4W', iconName: 'directions_car' },
  { id: 'bike', label: '2W', iconName: 'two_wheeler' },
  { id: 'ev', label: 'EV', iconName: 'electric_bolt' },
];

const DEMO_STATES: Array<{
  id: PermitDemoState;
  desktopLabel: string;
  mobileLabel: string;
}> = [
  { id: 'active', desktopLabel: 'Active Permit', mobileLabel: 'Active' },
  { id: 'expiring', desktopLabel: 'Expiring Soon', mobileLabel: 'Expiring' },
  { id: 'pending', desktopLabel: 'Application Pending', mobileLabel: 'Pending' },
  { id: 'none', desktopLabel: 'No Active Permits', mobileLabel: 'No Permits' },
  {
    id: 'empty-history',
    desktopLabel: 'Empty History',
    mobileLabel: 'Empty History',
  },
];

export function PermitsPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const {
    alerts,
    catalogZones,
    setSelectedZoneId,
    vehicleMode,
    setVehicleMode,
    cycleVehicleMode,
    unreadAlerts,
    markAlertsRead,
    toastMessage,
    showToast,
    dismissToast,
  } = useParking();

  const discoveryRef = useRef<HTMLElement | null>(null);

  const [demoState, setDemoState] = useState<PermitDemoState>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategoryId, setExpandedCategoryId] = useState<
    PermitCategory['id'] | null
  >(null);
  const [inspectorDetailsExpanded, setInspectorDetailsExpanded] =
    useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(true);
  const [renewalModalOpen, setRenewalModalOpen] = useState(false);
  const [renewedStates, setRenewedStates] = useState<
    Partial<Record<PermitDemoState, boolean>>
  >({});

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);

  const activePermit: DemoPermitRecord | null = useMemo(() => {
    if (demoState === 'none') return null;
    if (demoState === 'expiring') return DEMO_PERMIT_RECORDS.expiring;
    if (demoState === 'pending') return DEMO_PERMIT_RECORDS.pending;
    return DEMO_PERMIT_RECORDS.active;
  }, [demoState]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DEMO_PERMIT_CATEGORIES;
    return DEMO_PERMIT_CATEGORIES.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.shortDescription.toLowerCase().includes(q) ||
        cat.eligibility.toLowerCase().includes(q) ||
        cat.requiredDocs.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DEMO_PERMIT_HISTORY;
    return DEMO_PERMIT_HISTORY.filter(
      (item) =>
        item.ref.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.statusLabel.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleSelectDemoState = useCallback(
    (next: PermitDemoState) => {
      setDemoState(next);
      setInspectorDetailsExpanded(false);
      if (next === 'empty-history') {
        setHistoryExpanded(true);
      }
      const matched = DEMO_STATES.find((item) => item.id === next);
      if (matched) {
        showToast(`Demo preview switched: ${matched.desktopLabel}`);
      }
    },
    [showToast]
  );

  const handleToggleCategory = useCallback((id: PermitCategory['id']) => {
    setExpandedCategoryId((prev) => (prev === id ? null : id));
  }, []);

  const handleToggleNotifications = useCallback(() => {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    if (next) {
      markAlertsRead();
    }
  }, [markAlertsRead, notificationsOpen]);

  const handleScrollToDiscovery = useCallback(() => {
    discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleConfirmRenewal = useCallback(() => {
    if (!activePermit) {
      setRenewalModalOpen(false);
      return;
    }
    setRenewedStates((prev) => ({ ...prev, [demoState]: true }));
    setRenewalModalOpen(false);
    showToast(
      `DEMO renewal logged for ${activePermit.id}. No official permit application submitted.`
    );
  }, [activePermit, demoState, showToast]);

  const vehicleIconName =
    vehicleMode === 'bike'
      ? 'two_wheeler'
      : vehicleMode === 'ev'
        ? 'electric_bolt'
        : 'directions_car';
  const vehicleLabel =
    vehicleMode === 'bike' ? '2W' : vehicleMode === 'ev' ? 'EV' : '4W';
  const renewalLogged = Boolean(renewedStates[demoState]);

  return (
    <>
      {isDesktop ? (
        <div className="min-h-screen lg:h-screen flex bg-surface text-on-surface overflow-x-hidden">
          <LeftNavRail
            activeSection="permits"
            onSelectSection={() => {}}
            onOpenPermits={() => setWalletOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            {/* Top Search & Telemetry Bar */}
            <header className="h-16 shrink-0 border-b border-outline-variant bg-surface-container-lowest px-gutter-xl flex items-center justify-between gap-gutter-lg z-20">
              <div className="flex items-center gap-gutter-md flex-1 max-w-2xl">
                <div className="relative flex-1 max-w-md">
                  <div className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-1.5 focus-within:border-primary focus-within:bg-surface-container-lowest dark:focus-within:bg-surface-container transition-colors duration-state-change">
                    <MaterialIcon
                      name="search"
                      size={18}
                      className="text-on-surface-variant mr-2"
                    />
                    <input
                      id="permit-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search permit categories, IDs, or zones..."
                      aria-label="Search permit categories or application references"
                      className="w-full bg-transparent text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="text-on-surface-variant hover:text-on-surface ml-1 flex items-center"
                      >
                        <MaterialIcon name="close" size={16} />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="hidden xl:flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-unknown" />
                  <span className="font-mono text-mono-sm">
                    BENGALURU · DEMO PERMITS
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-gutter-sm">
                <div
                  role="group"
                  aria-label="Vehicle type"
                  className="inline-flex rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-0.5"
                >
                  {VEHICLES.map(({ id, label, iconName }) => {
                    const selected = vehicleMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setVehicleMode(id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                          selected
                            ? 'bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-outline-variant'
                            : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                        )}
                      >
                        <MaterialIcon name={iconName} size={16} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                  }
                  aria-pressed={isDark}
                  className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
                >
                  <MaterialIcon
                    name={isDark ? 'light_mode' : 'dark_mode'}
                    size={18}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notifications"
                  className="relative w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors duration-state-change"
                >
                  <MaterialIcon name="notifications" size={20} />
                  {unreadAlerts ? (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-available" />
                  ) : null}
                </button>
              </div>
            </header>

            {/* Main Permits Workspace */}
            <main className="flex-1 min-h-0 flex overflow-hidden">
              <div className="flex-1 min-w-0 overflow-y-auto px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
                {/* Editorial Title & Primary CTA */}
                <div className="flex items-start justify-between gap-gutter-md flex-wrap">
                  <div>
                    <div className="flex items-center gap-gutter-sm mb-1 flex-wrap">
                      <h1 className="font-headline text-headline-lg text-on-surface">
                        Parking Permits
                      </h1>
                      <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-on-surface-variant">
                        PERMIT CENTRE
                      </span>
                      <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-unknown-container border border-unknown/30 text-on-unknown-container">
                        DEMO / UNVERIFIED
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Category guidelines, active permit inspection, and illustrative permit history (Bengaluru Demo).
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleScrollToDiscovery}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary hover:bg-primary-container dark:hover:text-on-primary-container text-on-primary font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
                  >
                    <MaterialIcon name="policy" size={18} />
                    <span>Explore Permits</span>
                  </button>
                </div>

                {/* Demo State Switcher Bar */}
                <section
                  aria-label="Demo permit preview states"
                  className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-gutter-md py-gutter-sm flex flex-wrap items-center gap-gutter-sm"
                >
                  <div className="flex items-center gap-1.5 pr-gutter-sm border-r border-outline-variant text-on-surface-variant">
                    <MaterialIcon name="science" size={16} />
                    <span className="font-mono text-mono-sm">DEMO STATE:</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {DEMO_STATES.map((item) => {
                      const active = demoState === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSelectDemoState(item.id)}
                          className={cn(
                            'px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                            active
                              ? 'border border-transparent bg-primary text-on-primary'
                              : 'border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface-variant hover:text-on-surface hover:border-primary'
                          )}
                        >
                          {item.desktopLabel}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Overview Summary Cards */}
                <PermitOverviewCards
                  demoState={demoState}
                  variant="desktop"
                  onSelectState={handleSelectDemoState}
                />

                {/* Permit Discovery Section */}
                <section
                  ref={discoveryRef}
                  id="discovery-section"
                  aria-label="Permit discovery categories"
                  className="flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-md flex-wrap">
                    <div className="flex items-center gap-gutter-sm">
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Permit Discovery
                      </h2>
                      <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-on-surface-variant tabular-nums">
                        {filteredCategories.length} CATEGORIES · DEMO / UNVERIFIED
                      </span>
                    </div>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Select any category to inspect eligibility and required demo documents
                    </span>
                  </div>

                  {filteredCategories.length === 0 ? (
                    <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-lg flex items-center justify-between gap-gutter-md">
                      <div>
                        <p className="font-label text-title-md text-on-surface">
                          No permit categories match &ldquo;{searchQuery}&rdquo;
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Clear your search filter to inspect all 5 demo permit categories.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary font-label text-label-sm hover:border-primary transition-colors duration-state-change"
                      >
                        Reset Search
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-md">
                      {filteredCategories.map((category) => (
                        <PermitCategoryCard
                          key={category.id}
                          category={category}
                          expanded={expandedCategoryId === category.id}
                          variant="desktop"
                          onToggleExpand={handleToggleCategory}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* Application History Ledger */}
                <PermitApplicationHistory
                  records={filteredHistory}
                  isEmptyHistory={demoState === 'empty-history'}
                  expanded={historyExpanded}
                  variant="desktop"
                  onToggleExpand={() => setHistoryExpanded((prev) => !prev)}
                  onRestoreHistory={() => handleSelectDemoState('active')}
                />
              </div>

              {/* Right Active Permit Inspector */}
              <PermitDetailsPanel
                permit={activePermit}
                detailsExpanded={inspectorDetailsExpanded}
                renewalLogged={renewalLogged}
                onToggleDetails={() =>
                  setInspectorDetailsExpanded((prev) => !prev)
                }
                onOpenRenewalModal={() => setRenewalModalOpen(true)}
                onRestoreDemoPermit={() => handleSelectDemoState('active')}
              />
            </main>
          </div>
        </div>
      ) : (
        /* Mobile Viewport Layout (< 1024px) */
        <div className="h-[100dvh] w-full flex flex-col bg-surface text-on-surface overflow-x-hidden">
          <header className="shrink-0 border-b border-outline-variant bg-surface-container-lowest px-gutter-md pt-gutter-sm pb-gutter-sm flex flex-col gap-gutter-xs z-20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-gutter-xs min-w-0">
                <div className="w-8 h-8 rounded bg-primary dark:bg-primary-container text-on-primary dark:text-on-primary-container dark:border dark:border-primary/30 flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={18} variant="mobile" />
                </div>
                <div className="min-w-0">
                  <span className="font-headline text-title-md text-on-surface block leading-none">
                    SthalSync
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant block leading-tight truncate">
                    BENGALURU CENTRAL
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={cycleVehicleMode}
                  aria-label={`Switch vehicle mode (current ${vehicleLabel})`}
                  className="h-9 px-gutter-sm rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface inline-flex items-center gap-1 font-label text-label-sm"
                >
                  <MaterialIcon name={vehicleIconName} size={16} />
                  <span>{vehicleLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                  }
                  aria-pressed={isDark}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon
                    name={isDark ? 'light_mode' : 'dark_mode'}
                    size={17}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notifications"
                  className="relative w-9 h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon name="notifications" size={18} />
                  {unreadAlerts ? (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-available" />
                  ) : null}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-xs pt-0.5">
              <h1 className="font-headline text-headline-md text-on-surface">
                Parking Permits
              </h1>
              <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-unknown-container border border-unknown/30 text-on-unknown-container shrink-0">
                DEMO / UNVERIFIED
              </span>
            </div>

            {/* Compact Search */}
            <div className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-sm py-1 focus-within:border-primary">
              <MaterialIcon
                name="search"
                size={16}
                className="text-on-surface-variant mr-1.5"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search permits or application ref..."
                aria-label="Search permits on mobile"
                className="w-full bg-transparent text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear mobile search"
                  className="text-on-surface-variant hover:text-on-surface ml-1 flex items-center"
                >
                  <MaterialIcon name="close" size={15} />
                </button>
              ) : null}
            </div>

            {/* Scrollable Demo State Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              {DEMO_STATES.map((item) => {
                const active = demoState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectDemoState(item.id)}
                    className={cn(
                      'shrink-0 px-2 py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
                      active
                        ? 'bg-primary text-on-primary border border-transparent'
                        : 'border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface-variant'
                    )}
                  >
                    {item.mobileLabel}
                  </button>
                );
              })}
            </div>
          </header>

          <main className="flex-1 min-h-0 overflow-y-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-md">
            <PermitOverviewCards
              demoState={demoState}
              variant="mobile"
              onSelectState={handleSelectDemoState}
            />

            <ActivePermitCard
              permit={activePermit}
              detailsExpanded={inspectorDetailsExpanded}
              renewalLogged={renewalLogged}
              onToggleDetails={() =>
                setInspectorDetailsExpanded((prev) => !prev)
              }
              onOpenRenewalModal={() => setRenewalModalOpen(true)}
              onRestoreDemoPermit={() => handleSelectDemoState('active')}
            />

            <section
              ref={discoveryRef}
              id="discovery-section"
              aria-label="Permit categories"
              className="flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Permit Categories
                </h2>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {filteredCategories.length} DEMO
                </span>
              </div>

              {filteredCategories.length === 0 ? (
                <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md flex flex-col items-start gap-gutter-xs">
                  <p className="font-label text-title-md text-on-surface">
                    No matching permit category
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-gutter-sm py-1 rounded-sm border border-outline-variant text-primary font-label text-label-sm"
                  >
                    Reset Search
                  </button>
                </div>
              ) : (
                filteredCategories.map((category) => (
                  <PermitCategoryCard
                    key={category.id}
                    category={category}
                    expanded={expandedCategoryId === category.id}
                    variant="mobile"
                    onToggleExpand={handleToggleCategory}
                  />
                ))
              )}
            </section>

            <PermitApplicationHistory
              records={filteredHistory}
              isEmptyHistory={demoState === 'empty-history'}
              expanded={historyExpanded}
              variant="mobile"
              onToggleExpand={() => setHistoryExpanded((prev) => !prev)}
              onRestoreHistory={() => handleSelectDemoState('active')}
            />

            <button
              type="button"
              onClick={handleScrollToDiscovery}
              className="w-full py-gutter-sm px-gutter-md rounded bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <MaterialIcon name="policy" size={18} />
              <span>Explore Permits</span>
            </button>
          </main>

          <MobileBottomNav
            activeSection="permits"
            onSelectSection={() => {}}
          />
        </div>
      )}

      {/* Overlays & Modals */}
      <NotificationsPopover
        open={notificationsOpen}
        alerts={alerts}
        onSelectZone={(zoneId) => {
          setSelectedZoneId(zoneId);
          setNotificationsOpen(false);
          navigate('/explore');
        }}
        onClose={() => setNotificationsOpen(false)}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <PermitWalletModal
        open={walletOpen}
        zones={catalogZones}
        onClose={() => setWalletOpen(false)}
      />
      <PermitRenewalModal
        open={renewalModalOpen}
        permit={activePermit}
        onConfirm={handleConfirmRenewal}
        onCancel={() => setRenewalModalOpen(false)}
      />
      <ToastBanner message={toastMessage} onDismiss={dismissToast} />
    </>
  );
}
