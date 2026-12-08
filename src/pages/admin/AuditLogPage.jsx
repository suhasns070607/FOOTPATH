import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../../api/analyticsApi';
import { ISSUE_STATUSES } from '../../utils/constants';
import { formatDateTime } from '../../utils/date';
import { useDebounce } from '../../hooks/useDebounce';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import StatusChip from '../../components/StatusChip';
import Pagination from '../../components/ui/Pagination';
import { TableSkeleton } from '../../components/ui/Skeleton';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';

export default function AuditLogPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['audit-logs', status, debouncedSearch],
    queryFn: () => analyticsApi.getAuditLogs({ status, search: debouncedSearch || undefined }),
  });

  const logs = query.data || [];
  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(logs.length / pageSize));
  const paginated = logs.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">System Audit Log</h1>
        <p className="mt-1 text-sm text-slate-600">
          Immutable timeline of every status change, assignment, and citizen verification.
        </p>
      </div>

      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Search audit log"
            placeholder="Ticket ID, actor name, ward, or note..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Status event"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Events' },
              ...ISSUE_STATUSES.map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>
      </Card>

      {query.isLoading ? (
        <TableSkeleton rows={10} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={query.refetch} />
      ) : paginated.length ? (
        <Card className="space-y-4">
          <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5 pl-6">
            {paginated.map((log) => (
              <li key={log.id} className="relative">
                <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white ring-2 ring-brand-500">
                  <span className="h-2 w-2 rounded-full bg-brand-600" />
                </span>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/issues/${log.issueId}`}
                      className="text-sm font-bold text-brand-700 hover:underline"
                    >
                      {log.issueId}
                    </Link>
                    <StatusChip status={log.status} size="sm" />
                    <span className="text-xs text-slate-500">· {log.wardName}</span>
                  </div>
                  <time className="text-xs text-slate-500">{formatDateTime(log.timestamp)}</time>
                </div>
                <p className="mt-1 text-sm text-slate-700">{log.note}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Actor: <strong className="text-slate-700">{log.actorName}</strong>{' '}
                  <span className="capitalize">({log.actorRole})</span>
                </p>
              </li>
            ))}
          </ol>

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={logs.length}
            onPageChange={setPage}
          />
        </Card>
      ) : (
        <EmptyState title="No audit events match" description="Try clearing your search filter." />
      )}
    </div>
  );
}
