import { useMemo, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminInventoryTable } from '@/components/admin/AdminInventoryTable';
import { AdminZoneEditor } from '@/components/admin/AdminZoneEditor';
import { AdminZoneInspector } from '@/components/admin/AdminZoneInspector';
import { useAdmin } from '@/context/AdminContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { AdminLayout } from '@/layouts/AdminLayout';
import type {
  AdminParkingCategory,
  AdminParkingStatus,
  AdminParkingZone,
} from '@/types/admin';

function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function AdminInventoryPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const {
    zones,
    loading,
    wardFilter,
    selectedZoneId,
    setSelectedZoneId,
    createZone,
    updateZoneMetadata,
    updateLegalVerification,
    addParkingSpace,
    recordObservation,
    showAdminToast,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminParkingStatus>(
    'ALL'
  );
  const [categoryFilter, setCategoryFilter] = useState<
    'ALL' | AdminParkingCategory
  >('ALL');

  const [editorMode, setEditorMode] = useState<'add' | 'edit'>('edit');
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);

  const filteredZones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zones.filter((z) => {
      const matchWard = wardFilter === 'ALL' || z.localityShort === wardFilter;
      const matchQuery =
        !q ||
        z.id.toLowerCase().includes(q) ||
        z.slug.toLowerCase().includes(q) ||
        z.name.toLowerCase().includes(q) ||
        z.localityShort.toLowerCase().includes(q) ||
        z.address.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || z.status === statusFilter;
      const matchCategory =
        categoryFilter === 'ALL' || z.category === categoryFilter;
      return matchWard && matchQuery && matchStatus && matchCategory;
    });
  }, [zones, wardFilter, searchQuery, statusFilter, categoryFilter]);

  const selectedZone = useMemo(
    () =>
      filteredZones.find((z) => z.id === selectedZoneId) ??
      zones.find((z) => z.id === selectedZoneId) ??
      filteredZones[0] ??
      null,
    [filteredZones, zones, selectedZoneId]
  );

  const handleOpenAdd = () => {
    setEditorMode('add');
    if (isDesktop) {
      document
        .getElementById('zone-form-panel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      setMobileEditorOpen(true);
    }
  };

  const handleOpenEdit = (zone: AdminParkingZone) => {
    setSelectedZoneId(zone.id);
    setEditorMode('edit');
    if (isDesktop) {
      document
        .getElementById('zone-form-panel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      setMobileEditorOpen(true);
    }
  };

  const handleExportCsv = () => {
    if (filteredZones.length === 0) {
      showAdminToast('No Nagpur zones in current view to export.');
      return;
    }

    const headers = [
      'ID',
      'Slug',
      'Name',
      'Ward',
      'Address',
      'PostalCode',
      'Category',
      'LegalVerification',
      'EffectiveStatus',
      'IsStale',
      'TotalCapacity',
      'AvailableSpaces',
      'ConfidencePercent',
      'Latitude',
      'Longitude',
      'LastObservedAt',
    ];

    const rows = filteredZones.map((z) =>
      [
        z.id,
        z.slug,
        z.name,
        z.localityShort,
        z.address,
        z.postalCode,
        z.category,
        z.verificationStatus,
        z.status,
        z.isStale,
        z.totalCapacity,
        z.availableSpaces ?? '',
        z.confidencePercent ?? '',
        z.latitude,
        z.longitude,
        z.lastObservedAt ?? '',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );

    const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `sthalsync-nagpur-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    showAdminToast(`Exported ${filteredZones.length} Nagpur parking location(s) to CSV.`);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
  };

  return (
    <AdminLayout
      activeSection="inventory"
      title="Nagpur Parking Inventory"
      subtitle="Register Nagpur locations (UNVERIFIED / UNKNOWN), configure vehicle spaces, verify legal authority, and record observations."
      mobileSubtitle={`${zones.length} Nagpur Location(s)`}
      hideNotificationsOnMobile
      mobileHeaderAction={
        <button
          type="button"
          onClick={handleOpenAdd}
          className="min-h-10 px-3 rounded-xl bg-info text-on-info font-label text-label-sm flex items-center gap-1 shrink-0 shadow-sm"
        >
          <MaterialIcon name="add" size={16} />
          <span>Add Zone</span>
        </button>
      }
    >
      {isDesktop ? (
        <>
          {/* Search, Filters & Actions Bar */}
          <section
            aria-label="Inventory filters and actions"
            className="rounded-2xl border border-aurora-border aurora-glass-card p-4 flex items-center justify-between gap-3 flex-wrap shadow-sm"
          >
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative w-64">
                <MaterialIcon
                  name="search"
                  size={18}
                  className="text-aurora-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search slug, name, or ward..."
                  aria-label="Search zone slug, name, or ward"
                  className="w-full min-h-10 pl-10 pr-3 rounded-full border border-aurora-border bg-aurora-input/95 text-aurora-text placeholder:text-aurora-muted font-aurora-body text-[13px] focus:outline-none focus:border-[#1F6FB8] dark:focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/25"
                />
              </div>

              <select
                aria-label="Filter by availability status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | AdminParkingStatus)
                }
                className="min-h-10 px-3.5 rounded-full border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body font-semibold text-[12px] focus:outline-none focus:border-[#1F6FB8] dark:focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/25"
              >
                <option value="ALL">Status: All</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="UNKNOWN">UNKNOWN</option>
                <option value="NOT_ALLOWED">NOT_ALLOWED</option>
                <option value="TEMPORARILY_CLAIMED">TEMPORARILY_CLAIMED</option>
              </select>

              <select
                aria-label="Filter by parking category"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as 'ALL' | AdminParkingCategory
                  )
                }
                className="min-h-10 px-3.5 rounded-full border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body font-semibold text-[12px] focus:outline-none focus:border-[#1F6FB8] dark:focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/25"
              >
                <option value="ALL">Category: All</option>
                <option value="ON_STREET_CURB">On-Street Curb</option>
                <option value="OFF_STREET_LOT">Off-Street Lot</option>
                <option value="MULTI_LEVEL">Multi-Level</option>
                <option value="METRO_PARK_AND_RIDE">Metro Park &amp; Ride</option>
                <option value="EV_HUB">EV Hub</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-10 px-4 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[13px] flex items-center gap-1.5 hover:border-[#1F6FB8] dark:hover:border-brand-blue transition-colors"
              >
                <MaterialIcon name="download" size={18} />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="min-h-10 px-5 rounded-full bg-[#1F6FB8] hover:bg-[#195E9D] text-white dark:bg-brand-blue dark:hover:bg-[#5AC8FF] dark:text-[#00253A] font-aurora-body font-semibold text-[13px] flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <MaterialIcon name="add" size={18} />
                <span>Add Nagpur Zone</span>
              </button>
            </div>
          </section>

          {/* Table (8 cols) + Right Inspector (4 cols) */}
          <section
            aria-label="Parking inventory table and inspector"
            className="grid grid-cols-12 gap-5 items-start"
          >
            <AdminInventoryTable
              zones={filteredZones}
              totalCount={zones.length}
              selectedZoneId={selectedZone?.id ?? ''}
              loading={loading}
              variant="desktop"
              onSelectZone={setSelectedZoneId}
              onEditZone={handleOpenEdit}
              onResetFilters={handleResetFilters}
            />

            <div className="col-span-4">
              <AdminZoneInspector
                mode="inventory"
                zone={selectedZone}
                onEditZone={() => selectedZone && handleOpenEdit(selectedZone)}
                onUpdateVerification={async (zoneId, payload) => {
                  await updateLegalVerification(zoneId, payload);
                }}
                onAddSpace={addParkingSpace}
                onRecordObservation={recordObservation}
              />
            </div>
          </section>

          <AdminZoneEditor
            mode={editorMode}
            zone={selectedZone}
            variant="desktop"
            onModeChange={setEditorMode}
            onCreateZone={async (draft) => {
              await createZone(draft);
            }}
            onUpdateZoneMetadata={async (zoneId, draft) => {
              await updateZoneMetadata(zoneId, draft);
            }}
          />
        </>
      ) : (
        /* Mobile Inventory */
        <>
          <div className="flex flex-col gap-2">
            <div className="relative">
              <MaterialIcon
                name="search"
                size={18}
                className="text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search slug, name, or ward..."
                aria-label="Search zone slug, name, or ward"
                className="w-full min-h-11 pl-9 pr-3 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-on-surface font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | AdminParkingStatus)
                }
                className="min-h-10 px-2.5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
              >
                <option value="ALL">Status: All</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="UNKNOWN">UNKNOWN</option>
                <option value="NOT_ALLOWED">NOT_ALLOWED</option>
                <option value="TEMPORARILY_CLAIMED">TEMPORARILY_CLAIMED</option>
              </select>

              <select
                aria-label="Filter category"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as 'ALL' | AdminParkingCategory
                  )
                }
                className="min-h-10 px-2.5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
              >
                <option value="ALL">Category: All</option>
                <option value="ON_STREET_CURB">On-Street Curb</option>
                <option value="OFF_STREET_LOT">Off-Street Lot</option>
                <option value="MULTI_LEVEL">Multi-Level</option>
                <option value="METRO_PARK_AND_RIDE">Metro Park &amp; Ride</option>
                <option value="EV_HUB">EV Hub</option>
              </select>
            </div>
          </div>

          <AdminInventoryTable
            zones={filteredZones}
            totalCount={zones.length}
            selectedZoneId={selectedZone?.id ?? ''}
            loading={loading}
            variant="mobile"
            onSelectZone={setSelectedZoneId}
            onEditZone={handleOpenEdit}
            onResetFilters={handleResetFilters}
          />

          <AdminZoneInspector
            mode="inventory"
            zone={selectedZone}
            onEditZone={() => selectedZone && handleOpenEdit(selectedZone)}
            onUpdateVerification={async (zoneId, payload) => {
              await updateLegalVerification(zoneId, payload);
            }}
            onAddSpace={addParkingSpace}
            onRecordObservation={recordObservation}
          />

          <AdminZoneEditor
            mode={editorMode}
            zone={selectedZone}
            variant="mobile"
            openOnMobile={mobileEditorOpen}
            onCloseMobile={() => setMobileEditorOpen(false)}
            onModeChange={setEditorMode}
            onCreateZone={async (draft) => {
              await createZone(draft);
            }}
            onUpdateZoneMetadata={async (zoneId, draft) => {
              await updateZoneMetadata(zoneId, draft);
            }}
          />
        </>
      )}
    </AdminLayout>
  );
}
