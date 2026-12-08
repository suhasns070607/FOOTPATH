import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Filter, Crosshair, X, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { issuesApi } from '../../api/issuesApi';
import { wardsApi } from '../../api/wardsApi';
import {
  BENGALURU_CENTER,
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  STATUS_META,
} from '../../utils/constants';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Input from '../../components/ui/Input';
import { IssueClusterMap } from '../../components/IssueClusterMap';
import Skeleton from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

export default function IssueMapPage() {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [ward, setWard] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [nearCoords, setNearCoords] = useState(null);
  const [mapCenter, setMapCenter] = useState(BENGALURU_CENTER);
  const [mapZoom, setMapZoom] = useState(12);
  const [showHeatmap, setShowHeatmap] = useState(false);

  const wardsQuery = useQuery({
    queryKey: ['wards'],
    queryFn: () => wardsApi.list(),
  });

  const issuesQuery = useQuery({
    queryKey: ['map-issues', category, status, ward, dateFrom, dateTo, nearCoords],
    queryFn: () =>
      issuesApi.list({
        category,
        status,
        ward,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        near: nearCoords ? `${nearCoords.lat},${nearCoords.lng}` : undefined,
        radius: 3000,
        limit: 200,
      }),
  });

  function handleNearMe() {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setNearCoords(coords);
        setMapCenter([coords.lat, coords.lng]);
        setMapZoom(14);
        toast.success('Showing issues within 3 km of your location.');
      },
      () => {
        // Fallback demo center in Koramangala if permission denied
        const demo = { lat: 12.9352, lng: 77.6245 };
        setNearCoords(demo);
        setMapCenter([demo.lat, demo.lng]);
        setMapZoom(14);
        toast('Location permission unavailable — centered on Koramangala.', { icon: '📍' });
      }
    );
  }

  function resetFilters() {
    setCategory('all');
    setStatus('all');
    setWard('all');
    setDateFrom('');
    setDateTo('');
    setNearCoords(null);
    setMapCenter(BENGALURU_CENTER);
    setMapZoom(12);
  }

  const issues = issuesQuery.data?.items || [];

  return (
    <div className="relative flex flex-col h-[calc(100vh-4rem)] bg-slate-100">
      {/* Top Map Control Bar */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDrawerOpen((o) => !o)}
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            Filters
          </Button>
          <Button variant="outline" size="sm" onClick={handleNearMe}>
            <Crosshair className="h-4 w-4" aria-hidden="true" />
            Near Me
          </Button>
          <Button
            variant={showHeatmap ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowHeatmap((h) => !h)}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            {showHeatmap ? 'Clusters' : 'Heatmap'}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">{issues.length} issues shown</span>
          <div className="hidden sm:flex items-center gap-3">
            {['Reported', 'Assigned', 'In Progress', 'Fixed'].map((st) => (
              <span key={st} className="inline-flex items-center gap-1">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: STATUS_META[st].color }}
                />
                {st}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="relative flex-1 flex overflow-hidden">
        {/* Filter Drawer */}
        {drawerOpen && (
          <aside className="z-20 w-80 max-w-[85vw] shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-4 space-y-4 shadow-lg md:shadow-none">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Filter Issues</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filter drawer"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 md:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: 'all', label: 'All Statuses' },
                ...ISSUE_STATUSES.map((s) => ({ value: s, label: s })),
              ]}
            />

            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: 'all', label: 'All Categories' },
                ...ISSUE_CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
            />

            <Select
              label="BBMP Ward"
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              options={[
                { value: 'all', label: 'All Wards' },
                ...(wardsQuery.data || []).map((w) => ({
                  value: w.id,
                  label: `#${w.wardNumber} ${w.name}`,
                })),
              ]}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="From"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <Input
                label="To"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>

            {nearCoords && (
              <div className="rounded-lg bg-brand-50 border border-brand-200 p-2.5 text-xs text-brand-800 flex items-center justify-between">
                <span>Radius: 3 km around you</span>
                <button
                  type="button"
                  onClick={() => setNearCoords(null)}
                  className="font-semibold underline"
                >
                  Clear
                </button>
              </div>
            )}

            <Button variant="secondary" size="sm" onClick={resetFilters} className="w-full">
              Reset All Filters
            </Button>
          </aside>
        )}

        {/* Map Canvas */}
        <div className="flex-1 p-2 sm:p-3">
          {issuesQuery.isLoading ? (
            <Skeleton className="h-full w-full rounded-xl" />
          ) : issuesQuery.isError ? (
            <ErrorState message={issuesQuery.error?.message} onRetry={issuesQuery.refetch} />
          ) : (
            <IssueClusterMap
              issues={issues}
              center={mapCenter}
              zoom={mapZoom}
              heightClass="h-full"
              showHeatmap={showHeatmap}
            />
          )}
        </div>
      </div>
    </div>
  );
}
