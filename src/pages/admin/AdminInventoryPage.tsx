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

export function AdminInventoryPage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const {
    zones,
    selectedZoneId,
    setSelectedZoneId,
    saveDemoZone,
    showAdminToast,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminParkingStatus>(
    'ALL'
  );
  const [categoryFilter, setCategoryFilter] = useState<
    'ALL' | AdminParkingCategory
  >('ALL');
  const [forceEmpty, setForceEmpty] = useState(false);

  const [editorMode, setEditorMode] = useState<'add' | 'edit'>('edit');
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);

  const filteredZones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zones.filter((z) => {
      const matchQuery =
        !q ||
        z.id.toLowerCase().includes(q) ||
        z.name.toLowerCase().includes(q) ||
        z.location.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || z.status === statusFilter;
      const matchCategory =
        categoryFilter === 'ALL' || z.category === categoryFilter;
      return matchQuery && matchStatus && matchCategory;
    });
  }, [zones, searchQuery, statusFilter, categoryFilter]);

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? zones[0],
    [zones, selectedZoneId]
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

  const handleExportDemoCsv = () => {
    showAdminToast(
      `DEMO export prepared (${filteredZones.length} zones). Prototype simulation only — no file download triggered.`
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setForceEmpty(false);
  };

  return (
    <AdminLayout
      activeSection="inventory"
      title="Parking Inventory"
      subtitle="Manage registered parking zones, capacity, and verification metadata (Demo)."
      mobileSubtitle={`${zones.length} Demo Zones · Prototype Only`}
      hideNotificationsOnMobile
      mobileHeaderAction={
        <button
          type="button"
          onClick={handleOpenAdd}
          className="min-h-10 px-3 rounded bg-primary text-on-primary font-label text-label-sm flex items-center gap-1 shrink-0"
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
            className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative w-64">
                <MaterialIcon
                  name="search"
                  size={18}
                  className="text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search zone ID or name..."
                  aria-label="Search zone ID or name"
                  className="w-full min-h-10 pl-9 pr-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface placeholder:text-on-surface-variant font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              <select
                aria-label="Filter by availability status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | AdminParkingStatus)
                }
                className="min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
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
                className="min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">Category: All</option>
                <option value="Multi-Bay">Multi-Bay</option>
                <option value="Curbside">Curbside</option>
                <option value="Surface Lot">Surface Lot</option>
                <option value="EV Hub">EV Hub</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={forceEmpty}
                onClick={() => setForceEmpty((prev) => !prev)}
                className="min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface-variant hover:text-on-surface font-label text-label-sm"
              >
                {forceEmpty ? 'Show Inventory' : 'Empty State'}
              </button>
              <button
                type="button"
                onClick={handleExportDemoCsv}
                className="min-h-10 px-3.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-lg flex items-center gap-1.5 hover:border-primary"
              >
                <MaterialIcon name="download" size={18} />
                <span>Export Inventory</span>
              </button>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="min-h-10 px-4 rounded bg-primary text-on-primary font-label text-label-lg flex items-center gap-1.5 hover:bg-primary-container dark:hover:text-on-primary-container"
              >
                <MaterialIcon name="add" size={18} />
                <span>Add Parking Zone</span>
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
              selectedZoneId={selectedZone.id}
              forceEmpty={forceEmpty}
              variant="desktop"
              onSelectZone={setSelectedZoneId}
              onEditZone={handleOpenEdit}
              onResetFilters={handleResetFilters}
            />

            <div className="col-span-4">
              <AdminZoneInspector
                mode="inventory"
                zone={selectedZone}
                onEditZone={() => handleOpenEdit(selectedZone)}
              />
            </div>
          </section>

          {/* Inline Prototype Zone Editor */}
          <AdminZoneEditor
            mode={editorMode}
            zone={selectedZone}
            variant="desktop"
            onModeChange={setEditorMode}
            onSave={saveDemoZone}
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
                placeholder="Search zone ID or name..."
                aria-label="Search zone ID or name"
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
                <option value="Multi-Bay">Multi-Bay</option>
                <option value="Curbside">Curbside</option>
                <option value="Surface Lot">Surface Lot</option>
                <option value="EV Hub">EV Hub</option>
              </select>
            </div>
          </div>

          <AdminInventoryTable
            zones={filteredZones}
            selectedZoneId={selectedZone.id}
            forceEmpty={forceEmpty}
            variant="mobile"
            onSelectZone={setSelectedZoneId}
            onEditZone={handleOpenEdit}
            onResetFilters={handleResetFilters}
          />

          <AdminZoneEditor
            mode={editorMode}
            zone={selectedZone}
            variant="mobile"
            openOnMobile={mobileEditorOpen}
            onCloseMobile={() => setMobileEditorOpen(false)}
            onModeChange={setEditorMode}
            onSave={saveDemoZone}
          />
        </>
      )}
    </AdminLayout>
  );
}
