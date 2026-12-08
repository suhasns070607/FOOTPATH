import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AlertTriangle, Download, ShieldAlert } from 'lucide-react';
import { issuesApi } from '../../api/issuesApi';
import { usersApi } from '../../api/usersApi';
import { ISSUE_STATUSES } from '../../utils/constants';
import { downloadCsv } from '../../utils/csv';
import { useDebounce } from '../../hooks/useDebounce';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { ConfirmModal } from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import StatusChip, { SlaBadge } from '../../components/StatusChip';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

export default function AdminIssuesPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [page, setPage] = useState(1);
  const [forceCloseIssue, setForceCloseIssue] = useState(null);

  const issuesQuery = useQuery({
    queryKey: ['admin-issues', status, debouncedSearch, page],
    queryFn: () =>
      issuesApi.list({
        status,
        search: debouncedSearch || undefined,
        page,
        limit: 10,
      }),
  });

  const breachedQuery = useQuery({
    queryKey: ['admin-breached-issues'],
    queryFn: () => issuesApi.list({ slaState: 'breached', limit: 6 }),
  });

  const officialsQuery = useQuery({
    queryKey: ['officials'],
    queryFn: () => usersApi.listOfficials(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ issueId, payload }) => issuesApi.updateStatus(issueId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-breached-issues'] });
      toast.success('Issue updated');
      setForceCloseIssue(null);
    },
    onError: (err) => toast.error(err.message),
  });

  function handleExportCsv() {
    const items = issuesQuery.data?.items || [];
    downloadCsv(
      `footpathscore-issues-page-${page}.csv`,
      ['ID', 'Category', 'Severity', 'Status', 'Ward', 'Assigned Official', 'SLA Breached'],
      items.map((i) => [
        i.id,
        i.category,
        i.severity,
        i.status,
        i.wardName,
        i.assignedOfficialName || 'Unassigned',
        i.slaBreached ? 'Yes' : 'No',
      ])
    );
    toast.success('CSV exported');
  }

  const items = issuesQuery.data?.items || [];
  const breached = breachedQuery.data?.items || [];
  const officials = officialsQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">All Issues & Escalations</h1>
          <p className="mt-1 text-sm text-slate-600">
            Reassign ward tickets, monitor SLA escalations, or force-close resolved records.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleExportCsv}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Download CSV
        </Button>
      </div>

      {/* Escalation Panel for SLA-breached issues */}
      {breached.length > 0 && (
        <Card className="border-red-200 bg-red-50/50">
          <div className="flex items-center gap-2 mb-3 text-red-800">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-sm font-bold uppercase tracking-wider">
              SLA Breach Escalation Panel ({breachedQuery.data?.total || breached.length} active)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {breached.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-red-200 bg-white p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Link to={`/issues/${item.id}`} className="font-bold text-slate-900 hover:underline">
                    {item.id} · {item.wardName}
                  </Link>
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                </div>
                <p className="text-slate-600 truncate">{item.category}</p>
                <p className="text-red-700 font-semibold">
                  Escalated to: {item.escalatedTo || 'Chief Engineer (BBMP Zonal Office)'}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Search issues"
            placeholder="Ticket ID, ward, address..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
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
        </div>
      </Card>

      {issuesQuery.isLoading ? (
        <TableSkeleton rows={8} />
      ) : issuesQuery.isError ? (
        <ErrorState message={issuesQuery.error?.message} onRetry={issuesQuery.refetch} />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Ward & Category</th>
                  <th className="px-4 py-3">Status & SLA</th>
                  <th className="px-4 py-3">Reassign Official</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      <Link to={`/issues/${issue.id}`} className="hover:text-brand-700 hover:underline">
                        {issue.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{issue.category}</p>
                      <p className="text-xs text-slate-500">{issue.wardName}</p>
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <div>
                        <StatusChip status={issue.status} size="sm" />
                      </div>
                      <div>
                        <SlaBadge issue={issue} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Assign official for ${issue.id}`}
                        value={issue.assignedTo || ''}
                        onChange={(e) =>
                          updateMutation.mutate({
                            issueId: issue.id,
                            payload: {
                              assignedTo: e.target.value,
                              status: issue.status === 'Reported' ? 'Assigned' : undefined,
                              auditNote: 'Reassigned by BBMP Admin.',
                            },
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                      >
                        <option value="">Unassigned</option>
                        {officials.map((off) => (
                          <option key={off.id} value={off.id}>
                            {off.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!['Fixed', 'Verified', 'Rejected'].includes(issue.status) && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setForceCloseIssue(issue)}
                        >
                          Force Close
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={issuesQuery.data.page}
            totalPages={issuesQuery.data.totalPages}
            totalItems={issuesQuery.data.total}
            onPageChange={setPage}
          />
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(forceCloseIssue)}
        onClose={() => setForceCloseIssue(null)}
        title={`Force Close ${forceCloseIssue?.id}`}
        message="This administratively closes the ticket as Verified. Only use this if field verification was confirmed offline."
        confirmLabel="Force Close"
        loading={updateMutation.isPending}
        onConfirm={() =>
          updateMutation.mutate({
            issueId: forceCloseIssue.id,
            payload: {
              status: 'Verified',
              afterPhotoPreviewUrl:
                forceCloseIssue.afterPhotoUrl ||
                `https://picsum.photos/seed/admin-close-${forceCloseIssue.id}/800/560`,
              auditNote: 'Administratively force-closed by BBMP Admin.',
            },
          })
        }
      />
    </div>
  );
}
