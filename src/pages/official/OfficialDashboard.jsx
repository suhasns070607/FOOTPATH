import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ClipboardList,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Wrench,
} from 'lucide-react';
import { issuesApi } from '../../api/issuesApi';
import { useAuth } from '../../context/AuthContext';
import { getSlaInfo } from '../../utils/date';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusChip, { SeverityBadge, SlaBadge } from '../../components/StatusChip';
import { CardSkeleton } from '../../components/ui/Skeleton';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';

export default function OfficialDashboard() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['official-issues', user?.id],
    queryFn: () =>
      issuesApi.list({
        assignedTo: user.id,
        sort: 'sla_urgency',
        limit: 100,
      }),
    enabled: Boolean(user?.id),
  });

  const issues = query.data?.items || [];
  const active = issues.filter((i) => !['Fixed', 'Verified', 'Rejected'].includes(i.status));
  const dueToday = active.filter((i) => {
    const sla = getSlaInfo(i);
    return sla.hoursRemaining > 0 && sla.hoursRemaining <= 24;
  });
  const breached = active.filter((i) => getSlaInfo(i).isBreached);
  const weekAgo = Date.now() - 7 * 86400000;
  const fixedThisWeek = issues.filter(
    (i) =>
      ['Fixed', 'Verified'].includes(i.status) &&
      i.resolvedAt &&
      new Date(i.resolvedAt).getTime() >= weekAgo
  );

  const priorityList = active.slice(0, 7);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Ward Engineer Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Assigned footpath repairs prioritized by SLA deadline urgency.
          </p>
        </div>
        <Link to="/official/issues">
          <Button variant="primary">
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Open Work Queue
          </Button>
        </Link>
      </div>

      {query.isLoading ? (
        <CardSkeleton count={4} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={query.refetch} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Assigned to Me</p>
                <p className="text-2xl font-extrabold text-slate-900">{active.length}</p>
              </div>
            </Card>

            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Due Today (&lt;24h)</p>
                <p className="text-2xl font-extrabold text-amber-700">{dueToday.length}</p>
              </div>
            </Card>

            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">SLA Breached</p>
                <p className="text-2xl font-extrabold text-red-600">{breached.length}</p>
              </div>
            </Card>

            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Fixed This Week</p>
                <p className="text-2xl font-extrabold text-emerald-700">{fixedThisWeek.length}</p>
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Priority Queue (Sorted by SLA Urgency)
              </h2>
              <Link
                to="/official/issues"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                All assigned <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {priorityList.length ? (
              <ul className="divide-y divide-slate-100">
                {priorityList.map((issue) => (
                  <li
                    key={issue.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={issue.beforePhotoUrl}
                        alt={issue.category}
                        className="h-12 w-16 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-500">{issue.id}</span>
                          <SeverityBadge severity={issue.severity} />
                          <StatusChip status={issue.status} size="sm" />
                        </div>
                        <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                          {issue.category} — {issue.wardName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{issue.address}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <SlaBadge issue={issue} />
                      <Link to={`/official/issues/${issue.id}`}>
                        <Button size="sm" variant="outline">
                          Resolve
                        </Button>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="Queue clear!"
                description="All assigned footpath issues have been resolved."
              />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
