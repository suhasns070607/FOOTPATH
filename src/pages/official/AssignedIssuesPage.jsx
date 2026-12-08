import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Table as TableIcon, Map as MapIcon, Route, Play } from 'lucide-react';
import { issuesApi } from '../../api/issuesApi';
import { useAuth } from '../../context/AuthContext';
import { ISSUE_CATEGORIES, ISSUE_SEVERITIES, ISSUE_STATUSES } from '../../utils/constants';
import { haversineDistanceMeters, formatDistance } from '../../utils/geo';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Tabs from '../../components/ui/Tabs';
import Pagination from '../../components/ui/Pagination';
import StatusChip, { SeverityBadge, SlaBadge } from '../../components/StatusChip';
import { IssueClusterMap } from '../../components/IssueClusterMap';
import { TableSkeleton } from '../../components/ui/Skeleton';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';

export default function AssignedIssuesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [slaState, setSlaState] = useState('all');
  const [viewMode, setViewMode] = useState('table');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);

  const query = useQuery({
    queryKey: ['official-queue', user?.id, status, category, severity, slaState, page, viewMode],
    queryFn: () =>
      issuesApi.list({
        assignedTo: user.id,
        status,
        category,
        severity,
        slaState,
        sort: 'sla_urgency',
        page: viewMode === 'map' ? 1 : page,
        limit: viewMode === 'map' ? 100 : 10,
      }),
    enabled: Boolean(user?.id),
  });

  const bulkInProgressMutation = useMutation({
    mutationFn: async (ids) => {
      await Promise.all(
        ids.map((id) =>
          issuesApi.updateStatus(id, {
            status: 'In Progress',
            workNotes: 'Scheduled for field crew inspection (bulk update).',
          })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['official-queue'] });
      queryClient.invalidateQueries({ queryKey: ['official-issues'] });
      toast.success(`Updated ${selectedIds.length} ticket(s) to In Progress`);
      setSelectedIds([]);
    },
    onError: (err) => toast.error(err.message),
  });

  const items = query.data?.items || [];

  // Route-ordered list using greedy nearest-neighbor starting from first issue / Bengaluru center
  const routeOrdered = useMemo(() => {
    const open = items.filter((i) => !['Fixed', 'Verified', 'Rejected'].includes(i.status));
    if (open.length <= 1) return open;
    const remaining = [...open];
    const ordered = [remaining.shift()];
    while (remaining.length) {
      const last = ordered[ordered.length - 1];
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let idx = 0; idx < remaining.length; idx++) {
        const d = haversineDistanceMeters(last.lat, last.lng, remaining[idx].lat, remaining[idx].lng);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      }
      const nextStop = remaining.splice(bestIdx, 1)[0];
      ordered.push({ ...nextStop, legDistanceMeters: bestDist });
    }
    return ordered;
  }, [items]);

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleAllOnPage() {
    const pageIds = items.map((i) => i.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Assigned Issues</h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter tickets, update progress in bulk, or follow the route-ordered field map.
          </p>
        </div>

        <Tabs
          activeTab={viewMode}
          onChange={setViewMode}
          tabs={[
            { id: 'table', label: 'Queue Table', icon: TableIcon },
            { id: 'map', label: 'Map & Route', icon: MapIcon },
          ]}
        />
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Statuses' },
              ...ISSUE_STATUSES.map((s) => ({ value: s, label: s })),
            ]}
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Categories' },
              ...ISSUE_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />
          <Select
            label="Severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Severities' },
              ...ISSUE_SEVERITIES.map((s) => ({ value: s, label: s })),
            ]}
          />
          <Select
            label="SLA State"
            value={slaState}
            onChange={(e) => {
              setSlaState(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All SLA States' },
              { value: 'breached', label: 'SLA Breached' },
              { value: 'due_soon', label: 'Due Soon (<12h)' },
              { value: 'within_sla', label: 'Within SLA' },
            ]}
          />
        </div>
      </Card>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && viewMode === 'table' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3">
          <span className="text-sm font-semibold text-brand-900">
            {selectedIds.length} issue(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              loading={bulkInProgressMutation.isPending}
              onClick={() => bulkInProgressMutation.mutate(selectedIds)}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Mark In Progress
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSelectedIds([])}>
              Clear Selection
            </Button>
          </div>
        </div>
      )}

      {query.isLoading ? (
        <TableSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={query.refetch} />
      ) : viewMode === 'map' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <IssueClusterMap issues={items} heightClass="h-[520px]" zoom={13} />
          </div>
          <Card className="lg:col-span-5 max-h-[520px] overflow-y-auto">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Route className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Suggested Field Route ({routeOrdered.length} stops)
            </h2>
            {routeOrdered.length ? (
              <ol className="space-y-3">
                {routeOrdered.map((stop, idx) => (
                  <li
                    key={stop.id}
                    className="rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-900">{stop.id}</span>
                        {stop.legDistanceMeters !== undefined && (
                          <span className="text-slate-500">
                            +{formatDistance(stop.legDistanceMeters)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-800 mt-1 truncate">
                        {stop.category}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{stop.address}</p>
                    </div>
                    <Link to={`/official/issues/${stop.id}`}>
                      <Button size="sm" variant="outline">
                        Open
                      </Button>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="No open stops" description="No open issues match these filters." />
            )}
          </Card>
        </div>
      ) : items.length ? (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all issues on page"
                      checked={
                        items.length > 0 && items.every((i) => selectedIds.includes(i.id))
                      }
                      onChange={toggleAllOnPage}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                  </th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Issue & Location</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">SLA</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${issue.id}`}
                        checked={selectedIds.includes(issue.id)}
                        onChange={() => toggleSelect(issue.id)}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{issue.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{issue.category}</p>
                      <p className="text-xs text-slate-500 truncate max-w-xs">
                        {issue.wardName} · {issue.address}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={issue.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={issue.status} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <SlaBadge issue={issue} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/official/issues/${issue.id}`}>
                        <Button size="sm" variant="primary">
                          Resolve
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={query.data.page}
            totalPages={query.data.totalPages}
            totalItems={query.data.total}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState title="No assigned issues" description="Try relaxing your filters." />
      )}
    </div>
  );
}
