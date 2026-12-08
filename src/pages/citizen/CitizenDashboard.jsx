import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  PlusCircle,
  ClipboardList,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ThumbsUp,
} from 'lucide-react';
import { issuesApi } from '../../api/issuesApi';
import { wardsApi } from '../../api/wardsApi';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusChip from '../../components/StatusChip';
import { ScoreBadge } from '../../components/ScoreGauge';
import { CardSkeleton } from '../../components/ui/Skeleton';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';
import { timeAgo } from '../../utils/date';

export default function CitizenDashboard() {
  const { user } = useAuth();

  const reportsQuery = useQuery({
    queryKey: ['my-reports', user?.id],
    queryFn: () => issuesApi.list({ reportedBy: user.id, limit: 100 }),
    enabled: Boolean(user?.id),
  });

  const wardQuery = useQuery({
    queryKey: ['ward-detail', user?.wardId],
    queryFn: () => wardsApi.getById(user.wardId),
    enabled: Boolean(user?.wardId),
  });

  const issues = reportsQuery.data?.items || [];
  const total = issues.length;
  const fixedCount = issues.filter((i) => ['Fixed', 'Verified'].includes(i.status)).length;
  const openCount = issues.filter((i) => !['Fixed', 'Verified', 'Rejected'].includes(i.status)).length;
  const totalUpvotes = issues.reduce((sum, i) => sum + (i.upvotes || 0), 0);
  const recent = issues.slice(0, 5);
  const ward = wardQuery.data?.ward;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your footpath reports and help keep Bengaluru walkable.
          </p>
        </div>
        <Link to="/citizen/report">
          <Button variant="primary">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Report an Issue
          </Button>
        </Link>
      </div>

      {/* Impact Banner */}
      <Card className="bg-gradient-to-r from-brand-700 to-emerald-800 text-white border-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Sparkles className="h-6 w-6 text-brand-200" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
                Your Civic Impact
              </p>
              <h2 className="mt-0.5 text-lg sm:text-xl font-bold">
                Your reports helped fix {fixedCount} footpath{fixedCount === 1 ? '' : 's'}!
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-brand-100">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" /> {totalUpvotes}
                </span>{' '}
                fellow citizens corroborated your reports.
              </p>
            </div>
          </div>

          {ward && (
            <Link
              to={`/wards/${ward.id}`}
              className="rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-right transition-colors"
            >
              <p className="text-[11px] uppercase tracking-wider text-brand-200">Your Home Ward</p>
              <p className="text-sm font-bold">{ward.name}</p>
              <div className="mt-1">
                <ScoreBadge score={ward.walkabilityScore} size="sm" />
              </div>
            </Link>
          )}
        </div>
      </Card>

      {/* Summary Cards */}
      {reportsQuery.isLoading ? (
        <CardSkeleton count={3} />
      ) : reportsQuery.isError ? (
        <ErrorState message={reportsQuery.error?.message} onRetry={reportsQuery.refetch} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <ClipboardList className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Reports</p>
                <p className="text-2xl font-extrabold text-slate-900">{total}</p>
              </div>
            </Card>

            <Card className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Clock className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Open / Active</p>
                <p className="text-2xl font-extrabold text-amber-700">{openCount}</p>
              </div>
            </Card>

            <Card className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Fixed & Verified</p>
                <p className="text-2xl font-extrabold text-emerald-700">{fixedCount}</p>
              </div>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Recent Report Activity</h2>
              <Link
                to="/citizen/reports"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recent.length ? (
              <ul className="divide-y divide-slate-100">
                {recent.map((issue) => (
                  <li key={issue.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={issue.beforePhotoUrl}
                        alt={issue.category}
                        className="h-12 w-16 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="text-sm font-semibold text-slate-900 hover:text-brand-700 truncate block"
                        >
                          {issue.id} · {issue.category}
                        </Link>
                        <p className="text-xs text-slate-500 truncate">
                          {issue.wardName} · {timeAgo(issue.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <StatusChip status={issue.status} size="sm" />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No reports yet"
                description="Spotted a broken slab or blocked footpath? Submit your first report."
                action={
                  <Link to="/citizen/report">
                    <Button size="sm">Report Issue</Button>
                  </Link>
                }
              />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
