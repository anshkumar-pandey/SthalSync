import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { DriverAccountModal } from '@/components/DriverAccountModal';
import { DriverMobileDrawer, LeftNavRail } from '@/components/layout/LeftNavRail';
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
import { PermitApplicationModal } from '@/components/permits/PermitApplicationModal';
import { PermitCategoryCard } from '@/components/permits/PermitCategoryCard';
import { PermitDetailsPanel } from '@/components/permits/PermitDetailsPanel';
import { PermitOverviewCards } from '@/components/permits/PermitOverviewCards';
import { useAuth } from '@/context/AuthContext';
import { useParking } from '@/context/ParkingContext';
import { useTheme } from '@/context/ThemeContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { permitsApi } from '@/services/permitsApi';
import type { VehicleMode } from '@/types/parking';
import type {
  IssuedPermitItem,
  PermitApplicationCreatePayload,
  PermitCategoryItem,
  SubmittedPermitApplicationItem,
} from '@/types/permit';

const VEHICLES: Array<{ id: VehicleMode; label: string; iconName: string }> = [
  { id: 'car', label: '4W', iconName: 'directions_car' },
  { id: 'bike', label: '2W', iconName: 'two_wheeler' },
  { id: 'ev', label: 'EV', iconName: 'electric_bolt' },
];

export function PermitsPage() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, isProfileRegistered, backendUser } = useAuth();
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

  const [categories, setCategories] = useState<PermitCategoryItem[]>([]);
  const [issuedPermits, setIssuedPermits] = useState<IssuedPermitItem[]>([]);
  const [applications, setApplications] = useState<
    SubmittedPermitApplicationItem[]
  >([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPermitId, setSelectedPermitId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(
    null
  );
  const [inspectorDetailsExpanded, setInspectorDetailsExpanded] =
    useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(true);

  const [applicationModalOpen, setApplicationModalOpen] = useState(false);
  const [initialCategoryId, setInitialCategoryId] = useState<string | null>(
    null
  );
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const loadPermitsData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedCategories = await permitsApi.fetchCategories();
      setCategories(fetchedCategories);

      if (isProfileRegistered) {
        const [myPermits, myApps] = await Promise.all([
          permitsApi.fetchMyPermits(),
          permitsApi.fetchMyApplications(),
        ]);
        setIssuedPermits(myPermits);
        setApplications(myApps);
        setSelectedPermitId((prev) =>
          prev && myPermits.some((p) => p.id === prev)
            ? prev
            : myPermits[0]?.id ?? ''
        );
      } else {
        setIssuedPermits([]);
        setApplications([]);
        setSelectedPermitId('');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load Nagpur permit categories and records.'
      );
    } finally {
      setLoading(false);
    }
  }, [isProfileRegistered]);

  useEffect(() => {
    void loadPermitsData();
  }, [loadPermitsData, backendUser?.user_id]);

  const activePermit = useMemo<IssuedPermitItem | null>(
    () =>
      issuedPermits.find((p) => p.id === selectedPermitId) ??
      issuedPermits[0] ??
      null,
    [issuedPermits, selectedPermitId]
  );

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.code.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        (cat.eligibility_notes ?? '').toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.category_name.toLowerCase().includes(q) ||
        item.vehicle_registration.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
    );
  }, [applications, searchQuery]);

  const metrics = useMemo(
    () => ({
      approvedCount: issuedPermits.filter((p) => p.status === 'APPROVED').length,
      expiringCount: issuedPermits.filter((p) => p.status === 'EXPIRING_SOON')
        .length,
      pendingCount: applications.filter((a) => a.status === 'PENDING').length,
      totalApplicationsCount: applications.length,
    }),
    [issuedPermits, applications]
  );

  const handleToggleCategory = useCallback((id: string) => {
    setExpandedCategoryId((prev) => (prev === id ? null : id));
  }, []);

  const handleOpenApplication = useCallback((categoryId?: string) => {
    setInitialCategoryId(categoryId ?? null);
    setApplicationModalOpen(true);
  }, []);

  const handleSubmitApplication = useCallback(
    async (payload: PermitApplicationCreatePayload) => {
      const created = await permitsApi.submitApplication(payload);
      await loadPermitsData();
      setHistoryExpanded(true);
      showToast(
        `Permit application (${created.status}) queued for ${created.category_name}.`
      );
    },
    [loadPermitsData, showToast]
  );

  const handleToggleNotifications = useCallback(() => {
    setNotificationsOpen((prev) => {
      const next = !prev;
      if (next) markAlertsRead();
      return next;
    });
  }, [markAlertsRead]);

  const handleScrollToDiscovery = useCallback(() => {
    discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const vehicleIconName =
    vehicleMode === 'bike'
      ? 'two_wheeler'
      : vehicleMode === 'ev'
        ? 'electric_bolt'
        : 'directions_car';
  const vehicleLabel =
    vehicleMode === 'bike' ? '2W' : vehicleMode === 'ev' ? 'EV' : '4W';

  return (
    <>
      {isDesktop ? (
        <div className="min-h-screen md:h-screen flex bg-surface text-on-surface overflow-x-hidden">
          <LeftNavRail
            activeSection="permits"
            onSelectSection={() => {}}
            onOpenPermits={() => setWalletOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            {/* Top Search & Telemetry Bar */}
            <header className="h-16 shrink-0 border-b border-outline-variant bg-surface-container-lowest px-4 lg:px-gutter-xl flex items-center justify-between gap-3 lg:gap-gutter-lg z-20">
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
                      placeholder="Search permit categories, vehicles, or refs..."
                      aria-label="Search permit categories or applications"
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

                <div className="hidden xl:flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  <span className="font-mono text-mono-sm">
                    NAGPUR · PERMIT REGISTRY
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
                        className={`inline-flex items-center gap-1.5 px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change ${
                          selected
                            ? 'bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-outline-variant'
                            : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                        }`}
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
                        Nagpur Parking Permits
                      </h1>
                      <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
                        PERMIT CENTRE
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Municipal permit categories, issued credentials, and application tracking for Nagpur, Maharashtra.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void loadPermitsData()}
                      disabled={loading}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface font-label text-label-lg hover:border-primary transition-colors duration-state-change"
                    >
                      <MaterialIcon
                        name="refresh"
                        size={18}
                        className={loading ? 'spin-icon' : undefined}
                      />
                      <span>Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={
                        categories.length > 0
                          ? () => handleOpenApplication()
                          : handleScrollToDiscovery
                      }
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary hover:bg-primary-container dark:hover:text-on-primary-container text-on-primary font-label text-label-lg transition-colors duration-state-change active:scale-[0.98]"
                    >
                      <MaterialIcon name="edit_document" size={18} />
                      <span>
                        {categories.length > 0 ? 'Apply for Permit' : 'View Categories'}
                      </span>
                    </button>
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="rounded border border-restricted bg-restricted-container/70 text-on-restricted-container px-gutter-md py-gutter-sm flex items-center justify-between gap-3 flex-wrap"
                  >
                    <span className="font-body text-body-sm">{error}</span>
                    <button
                      type="button"
                      onClick={() => void loadPermitsData()}
                      className="px-gutter-sm py-1 rounded-sm border border-restricted font-label text-label-sm"
                    >
                      Retry
                    </button>
                  </div>
                ) : null}

                {/* Overview Summary Cards */}
                <PermitOverviewCards
                  approvedCount={metrics.approvedCount}
                  pendingCount={metrics.pendingCount}
                  expiringCount={metrics.expiringCount}
                  totalApplicationsCount={metrics.totalApplicationsCount}
                  loading={loading}
                  variant="desktop"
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
                        Configured Nagpur Permit Categories
                      </h2>
                      <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-on-surface-variant tabular-nums">
                        {filteredCategories.length} ACTIVE
                      </span>
                    </div>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Fees and payments are not processed online; applications require municipal verification
                    </span>
                  </div>

                  {loading && categories.length === 0 ? (
                    <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-lg flex items-center gap-2 text-on-surface-variant">
                      <MaterialIcon name="progress_activity" size={18} className="spin-icon text-primary" />
                      <span className="font-body text-body-sm">
                        Loading configured permit categories from backend...
                      </span>
                    </div>
                  ) : categories.length === 0 ? (
                    <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-lg flex flex-col gap-1">
                      <p className="font-label text-title-md text-on-surface">
                        No Nagpur Permit Categories Published
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        The backend permit catalog currently contains no active categories. Municipal administrators must configure permit categories before applications can be submitted.
                      </p>
                    </div>
                  ) : filteredCategories.length === 0 ? (
                    <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-lg flex items-center justify-between gap-gutter-md">
                      <div>
                        <p className="font-label text-title-md text-on-surface">
                          No permit categories match &ldquo;{searchQuery}&rdquo;
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Clear your search filter to inspect all configured categories.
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
                          onApply={handleOpenApplication}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* Application History Ledger */}
                <PermitApplicationHistory
                  records={filteredApplications}
                  isAuthenticated={isAuthenticated}
                  isProfileRegistered={isProfileRegistered}
                  hasCategories={categories.length > 0}
                  expanded={historyExpanded}
                  variant="desktop"
                  onToggleExpand={() => setHistoryExpanded((prev) => !prev)}
                  onOpenApplicationModal={() => handleOpenApplication()}
                />
              </div>

              {/* Right Issued Permit Inspector */}
              <PermitDetailsPanel
                permit={activePermit}
                permits={issuedPermits}
                onSelectPermit={setSelectedPermitId}
                isAuthenticated={isAuthenticated}
                isProfileRegistered={isProfileRegistered}
                hasCategories={categories.length > 0}
                detailsExpanded={inspectorDetailsExpanded}
                onToggleDetails={() =>
                  setInspectorDetailsExpanded((prev) => !prev)
                }
                onOpenApplicationModal={() => handleOpenApplication()}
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
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={mobileDrawerOpen}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface flex items-center justify-center shrink-0 hover:border-primary transition-colors duration-state-change"
                >
                  <MaterialIcon name="menu" size={20} />
                </button>
                <div className="w-8 h-8 rounded bg-primary dark:bg-primary-container text-on-primary dark:text-on-primary-container dark:border dark:border-primary/30 flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={18} variant="mobile" />
                </div>
                <div className="min-w-0">
                  <span className="font-headline text-title-md text-on-surface block leading-none">
                    SthalSync
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant block leading-tight truncate">
                    NAGPUR · MAHARASHTRA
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
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  aria-label="Driver account and reports"
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-primary flex items-center justify-center"
                >
                  <MaterialIcon name="person" size={18} />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-xs pt-0.5">
              <h1 className="font-headline text-headline-md text-on-surface">
                Parking Permits
              </h1>
              <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary shrink-0">
                NAGPUR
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
                placeholder="Search categories or vehicle ref..."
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
          </header>

          <main className="flex-1 min-h-0 overflow-y-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-md">
            {error ? (
              <div
                role="alert"
                className="rounded border border-restricted bg-restricted-container/70 text-on-restricted-container px-gutter-sm py-gutter-xs flex items-center justify-between gap-2"
              >
                <span className="font-body text-body-sm">{error}</span>
                <button
                  type="button"
                  onClick={() => void loadPermitsData()}
                  className="font-label text-label-sm underline shrink-0"
                >
                  Retry
                </button>
              </div>
            ) : null}

            <PermitOverviewCards
              approvedCount={metrics.approvedCount}
              pendingCount={metrics.pendingCount}
              expiringCount={metrics.expiringCount}
              totalApplicationsCount={metrics.totalApplicationsCount}
              loading={loading}
              variant="mobile"
            />

            <ActivePermitCard
              permit={activePermit}
              isAuthenticated={isAuthenticated}
              isProfileRegistered={isProfileRegistered}
              hasCategories={categories.length > 0}
              detailsExpanded={inspectorDetailsExpanded}
              onToggleDetails={() =>
                setInspectorDetailsExpanded((prev) => !prev)
              }
              onOpenApplicationModal={() => handleOpenApplication()}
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
                  {filteredCategories.length} ACTIVE
                </span>
              </div>

              {categories.length === 0 ? (
                <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-md">
                  <p className="font-body text-body-sm text-on-surface-variant">
                    No active Nagpur permit categories configured in the backend yet.
                  </p>
                </div>
              ) : filteredCategories.length === 0 ? (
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
                    onApply={handleOpenApplication}
                  />
                ))
              )}
            </section>

            <PermitApplicationHistory
              records={filteredApplications}
              isAuthenticated={isAuthenticated}
              isProfileRegistered={isProfileRegistered}
              hasCategories={categories.length > 0}
              expanded={historyExpanded}
              variant="mobile"
              onToggleExpand={() => setHistoryExpanded((prev) => !prev)}
              onOpenApplicationModal={() => handleOpenApplication()}
            />

            {categories.length > 0 ? (
              <button
                type="button"
                onClick={() => handleOpenApplication()}
                className="w-full py-gutter-sm px-gutter-md rounded bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <MaterialIcon name="edit_document" size={18} />
                <span>Submit Permit Application</span>
              </button>
            ) : null}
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
      <PermitApplicationModal
        open={applicationModalOpen}
        categories={categories}
        initialCategoryId={initialCategoryId}
        onSubmit={handleSubmitApplication}
        onCancel={() => setApplicationModalOpen(false)}
      />
      <DriverAccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
      />
      {!isDesktop ? (
        <DriverMobileDrawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          activeSection="permits"
          onSelectSection={() => {}}
          onOpenPermits={() => setWalletOpen(true)}
          onOpenAccount={() => setAccountOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : null}
      <ToastBanner message={toastMessage} onDismiss={dismissToast} />
    </>
  );
}
