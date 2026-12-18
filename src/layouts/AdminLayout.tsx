import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { AdminMobileNav } from '@/components/admin/AdminMobileNav';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { MaterialIcon } from '@/components/MaterialIcon';
import { SettingsModal, ToastBanner } from '@/components/Overlays';
import { useAdmin } from '@/context/AdminContext';
import { useTheme } from '@/context/ThemeContext';
import { ADMIN_NOTIFICATIONS, ADMIN_REGIONS } from '@/data/adminDemoData';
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
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const {
    reports,
    regionId,
    setRegionId,
    unreadNotifications,
    markNotificationsRead,
    toastMessage,
    dismissAdminToast,
  } = useAdmin();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const openReportCount = reports.filter(
    (r) => r.status === 'PENDING' || r.status === 'UNDER REVIEW'
  ).length;
  const activeReportBadgeCount = Math.max(openReportCount, reports.length + 8);

  const handleToggleNotifications = () => {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    if (next) {
      markNotificationsRead();
    }
  };

  return (
    <>
      {isDesktop ? (
        <div className="min-h-screen w-full flex bg-surface text-on-surface overflow-x-hidden">
          <AdminSidebar
            activeSection={activeSection}
            activeReportCount={activeReportBadgeCount}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="px-6 py-3.5 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container-lowest flex items-center justify-between gap-4 relative z-20">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="font-headline text-headline-md text-on-surface">
                    {title}
                  </h1>
                  <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
                    ADMIN CONSOLE · DEMO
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
                      aria-label="Select demo region"
                      value={regionId}
                      onChange={(e) => setRegionId(e.target.value)}
                      className="bg-transparent font-label text-label-sm text-on-surface focus:outline-none cursor-pointer pr-1"
                    >
                      {ADMIN_REGIONS.map((reg) => (
                        <option
                          key={reg.id}
                          value={reg.id}
                          className="bg-surface-container-lowest text-on-surface"
                        >
                          {reg.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                {desktopHeaderExtra}

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container">
                  <span className="w-2 h-2 rounded-full bg-available" />
                  <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                    SYNC 2M AGO
                  </span>
                </div>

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
              {children}
            </main>
          </div>
        </div>
      ) : (
        <div className="h-[100dvh] w-full flex flex-col bg-surface text-on-surface overflow-hidden">
          <header className="px-4 pt-4 pb-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container-lowest flex flex-col gap-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <Link to="/admin/overview" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <SthalSyncBrandMark size={16} variant="mobile" />
                </div>
                <div>
                  <span className="font-label text-label-lg text-on-surface block leading-none">
                    SthalSync Admin
                  </span>
                  <span className="font-mono text-mono-sm text-primary">
                    ADMIN CONSOLE · DEMO
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-1.5">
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
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-headline text-headline-md text-on-surface truncate">
                  {title}
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {mobileSubtitle}
                </p>
              </div>
              {mobileHeaderAction}
            </div>
          </header>

          <main className="flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-3.5">
            {children}
          </main>

          <AdminMobileNav activeSection={activeSection} />
        </div>
      )}

      {/* Admin Notification Centre Popover */}
      {notificationsOpen ? (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setNotificationsOpen(false)}
        >
          <section
            aria-label="Admin notifications"
            onClick={(e) => e.stopPropagation()}
            className="fixed top-16 right-4 lg:right-6 w-[calc(100vw-2rem)] max-w-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low shadow-xl overflow-hidden animate-surface-enter"
          >
            <div className="px-4 py-3 border-b border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-label text-label-lg text-on-surface">
                  Admin Operations Feed
                </span>
                <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant text-primary">
                  DEMO
                </span>
              </div>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                aria-label="Close notifications"
                className="text-on-surface-variant hover:text-on-surface"
              >
                <MaterialIcon name="close" size={18} />
              </button>
            </div>
            <div className="divide-y divide-outline-variant max-h-80 overflow-y-auto">
              {ADMIN_NOTIFICATIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(false);
                    navigate(`/admin/${item.targetSection}`);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-surface-container-low dark:hover:bg-surface-container flex flex-col gap-1 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-on-surface">
                      {item.title}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {item.detail}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <ToastBanner message={toastMessage} onDismiss={dismissAdminToast} />
    </>
  );
}
