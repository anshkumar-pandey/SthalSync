import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { AdminMobileNav } from '@/components/admin/AdminMobileNav';
import { AdminMobileDrawer, AdminSidebar } from '@/components/admin/AdminSidebar';
import { MaterialIcon } from '@/components/MaterialIcon';
import { SettingsModal, ToastBanner } from '@/components/Overlays';
import { useAdmin } from '@/context/AdminContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { AdminSectionId } from '@/types/admin';

interface AdminLayoutProps {
  activeSection: AdminSectionId;
  title: string;
  subtitle: string;
  mobileSubtitle: string;
  desktopHeaderExtra?: ReactNode;
  mobileHeaderAction?: ReactNode;
  hideRegionSelectorOnDesktop?: boolean;
  hideNotificationsOnMobile?: boolean;
  children: ReactNode;
}

function formatSyncTime(iso: string | null, loading: boolean): string {
  if (loading) return 'SYNCING...';
  if (!iso) return 'NOT SYNCED';
  return `SYNC ${new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function AdminLayout({
  activeSection,
  title,
  subtitle,
  mobileSubtitle,
  desktopHeaderExtra,
  mobileHeaderAction,
  hideRegionSelectorOnDesktop = false,
  hideNotificationsOnMobile = false,
  children,
}: AdminLayoutProps) {
  const isDesktopOrTablet = useMediaQuery('(min-width: 768px)');
  const { isDark, toggleTheme } = useTheme();
  const { backendUser, logout } = useAuth();
  const navigate = useNavigate();

  const {
    zones,
    reports,
    verifications,
    notifications,
    loading,
    error,
    lastSyncedAt,
    wardFilter,
    setWardFilter,
    unreadNotifications,
    markNotificationsRead,
    refreshAll,
    toastMessage,
    dismissAdminToast,
  } = useAdmin();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const wardOptions = useMemo(() => {
    const unique = Array.from(new Set(zones.map((z) => z.localityShort))).sort();
    return ['ALL', ...unique];
  }, [zones]);

  const openReportCount = reports.filter(
    (r) => r.status === 'PENDING' || r.status === 'UNDER_REVIEW'
  ).length;
  const pendingEmployeeCount = verifications.filter(
    (v) => v.status === 'PENDING_APPROVAL'
  ).length;

  const handleToggleNotifications = () => {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    if (next) {
      markNotificationsRead();
    }
  };

  const renderStateBanner = () => {
    if (error) {
      return (
        <div
          role="alert"
          className="rounded border border-restricted bg-restricted-container/70 text-on-restricted-container px-4 py-3 flex items-center justify-between gap-3 flex-wrap"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <MaterialIcon name="cloud_off" size={18} className="shrink-0" />
            <span className="font-body text-body-sm">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              void refreshAll();
            }}
            className="px-3 py-1 rounded bg-primary text-on-primary font-label text-label-sm shrink-0"
          >
            Retry
          </button>
        </div>
      );
    }
    if (loading && zones.length === 0) {
      return (
        <div className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-4 py-3 flex items-center gap-2.5 text-primary">
          <MaterialIcon name="progress_activity" size={18} className="spin-icon" />
          <span className="font-mono text-mono-sm">
            LOADING NAGPUR AUTHORITY WORKSPACE...
          </span>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      {isDesktopOrTablet ? (
        <div className="min-h-screen w-full flex bg-surface text-on-surface overflow-x-hidden">
          <AdminSidebar
            activeSection={activeSection}
            activeReportCount={openReportCount}
            pendingEmployeeCount={pendingEmployeeCount}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="px-4 lg:px-6 py-3.5 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container-lowest flex items-center justify-between gap-3 flex-wrap relative z-20">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="font-headline text-headline-md text-on-surface">
                    {title}
                  </h1>
                  <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
                    NAGPUR · {backendUser?.role ?? 'AUTH'}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {!hideRegionSelectorOnDesktop ? (
                  <div className="inline-flex items-center rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container px-2.5 py-1.5">
                    <MaterialIcon
                      name="location_city"
                      size={16}
                      className="text-primary mr-1.5 shrink-0"
                    />
                    <select
                      aria-label="Filter by Nagpur ward"
                      value={wardFilter}
                      onChange={(e) => setWardFilter(e.target.value)}
                      className="bg-transparent font-label text-label-sm text-on-surface focus:outline-none cursor-pointer pr-1"
                    >
                      {wardOptions.map((ward) => (
                        <option
                          key={ward}
                          value={ward}
                          className="bg-surface-container-lowest text-on-surface"
                        >
                          {ward === 'ALL' ? 'All Nagpur Wards' : ward}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                {desktopHeaderExtra}

                <button
                  type="button"
                  onClick={() => {
                    void refreshAll();
                  }}
                  aria-label="Refresh backend data"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:border-primary transition-colors duration-state-change"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      error ? 'bg-restricted' : 'bg-available'
                    }`}
                  />
                  <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                    {formatSyncTime(lastSyncedAt, loading)}
                  </span>
                  <MaterialIcon
                    name="refresh"
                    size={15}
                    className={loading ? 'spin-icon text-primary' : 'text-on-surface-variant'}
                  />
                </button>

                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  aria-label="Notification centre"
                  aria-expanded={notificationsOpen}
                  className="relative w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container transition-colors duration-state-change"
                >
                  <MaterialIcon name="notifications" size={18} />
                  {unreadNotifications > 0 ? (
                    <span className="font-mono text-mono-sm absolute -top-1.5 -right-1.5 px-1 rounded-sm bg-primary text-on-primary tabular-nums leading-tight">
                      {unreadNotifications}
                    </span>
                  ) : null}
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                  }
                  aria-pressed={isDark}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container transition-colors duration-state-change"
                >
                  <MaterialIcon
                    name={isDark ? 'light_mode' : 'dark_mode'}
                    size={18}
                  />
                </button>
              </div>
            </header>

            <main className="flex-1 p-6 flex flex-col gap-5 min-w-0">
              {renderStateBanner()}
              {children}
            </main>
          </div>
        </div>
      ) : (
        <div className="h-[100dvh] w-full flex flex-col bg-surface text-on-surface overflow-hidden">
          <header className="px-4 pt-4 pb-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container-lowest flex flex-col gap-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={mobileDrawerOpen}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center shrink-0 hover:border-primary transition-colors duration-state-change"
                >
                  <MaterialIcon name="menu" size={20} />
                </button>
                <Link to="/admin/overview" className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
                    <SthalSyncBrandMark size={16} variant="mobile" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-label text-label-lg text-on-surface block leading-none truncate">
                      SthalSync Ops
                    </span>
                    <span className="font-mono text-mono-sm text-primary block truncate">
                      NAGPUR · {backendUser?.role ?? 'AUTH'}
                    </span>
                  </div>
                </Link>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void refreshAll();
                  }}
                  aria-label="Refresh"
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon
                    name="refresh"
                    size={18}
                    className={loading ? 'spin-icon text-primary' : undefined}
                  />
                </button>

                {!hideNotificationsOnMobile ? (
                  <button
                    type="button"
                    onClick={handleToggleNotifications}
                    aria-label="Notifications"
                    aria-expanded={notificationsOpen}
                    className="relative w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
                  >
                    <MaterialIcon name="notifications" size={18} />
                    {unreadNotifications > 0 ? (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-available" />
                    ) : null}
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                  }
                  aria-pressed={isDark}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon
                    name={isDark ? 'light_mode' : 'dark_mode'}
                    size={18}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void logout().then(() => navigate('/login', { replace: true }));
                  }}
                  aria-label="Sign out"
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface flex items-center justify-center"
                >
                  <MaterialIcon name="logout" size={18} />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-headline text-headline-md text-on-surface truncate">
                  {title}
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant truncate">
                  {mobileSubtitle}
                </p>
              </div>
              {mobileHeaderAction}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            {renderStateBanner()}
            {children}
          </main>

          <AdminMobileNav activeSection={activeSection} />
        </div>
      )}

      {notificationsOpen ? (
        <div
          role="dialog"
          aria-label="Operations notifications"
          className="fixed top-16 right-4 lg:right-6 z-50 w-80 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high divide-y divide-outline-variant shadow-lg animate-surface-enter"
        >
          <div className="px-4 py-3 flex items-center justify-between">
            <span className="font-label text-label-lg text-on-surface">
              Operations Alerts
            </span>
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              aria-label="Close notifications"
              className="text-on-surface-variant hover:text-on-surface"
            >
              <MaterialIcon name="close" size={16} />
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="px-4 py-4 font-body text-body-sm text-on-surface-variant">
              No active operational alerts in Nagpur workspace.
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  navigate(`/admin/${notif.targetSection}`);
                }}
                className="w-full text-left px-4 py-3 hover:bg-surface-container-low dark:hover:bg-surface-container transition-colors duration-state-change flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-on-surface">
                    {notif.title}
                  </span>
                  <span className="font-mono text-mono-sm text-primary">
                    {notif.timestamp}
                  </span>
                </div>
                <span className="font-body text-body-sm text-on-surface-variant">
                  {notif.detail}
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      {!isDesktopOrTablet ? (
        <AdminMobileDrawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          activeSection={activeSection}
          activeReportCount={openReportCount}
          pendingEmployeeCount={pendingEmployeeCount}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      <ToastBanner message={toastMessage} onDismiss={dismissAdminToast} />
    </>
  );
}
