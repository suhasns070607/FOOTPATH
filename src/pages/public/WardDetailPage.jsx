import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, UserCheck, Clock, ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { wardsApi } from '../../api/wardsApi';
import Card from '../../components/ui/Card';
import ScoreGauge from '../../components/ScoreGauge';
import IssueCard from '../../components/IssueCard';
import { IssueClusterMap } from '../../components/IssueClusterMap';
import Pagination from '../../components/ui/Pagination';
import { CardSkeleton } from '../../components/ui/Skeleton';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';

const PIE_COLORS = [
  '#059669',
  '#0ea5e9',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
  '#14b8a6',
];

export default function WardDetailPage() {
  const { wardId } = useParams();
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['ward-detail', wardId],
    queryFn: () => wardsApi.getById(wardId),
  });

  const categoryData = useMemo(() => {
    const issues = query.data?.issues || [];
    const counts = {};
    for (const issue of issues) {
      counts[issue.category] = (counts[issue.category] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [query.data]);

  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <CardSkeleton count={3} />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState message={query.error?.message} onRetry={query.refetch} />
      </div>
    );
  }

  const { ward, issues } = query.data;
  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(issues.length / pageSize));
  const paginatedIssues = issues.slice((page - 1) * pageSize, page * pageSize);

  const breakdownRows = [
    {
      label: 'Resolution Speed (40%)',
      score: ward.breakdown.resolutionSpeedScore,
    },
    {
      label: 'Issue Density / km (25%)',
      score: ward.breakdown.densityScore,
    },
    {
      label: 'SLA Compliance (20%)',
      score: ward.breakdown.slaComplianceScore,
    },
    {
      label: 'Citizen Confirmations (15%)',
      score: ward.breakdown.citizenFeedbackScore,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700 mb-3"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Leaderboard
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {ward.name} <span className="text-slate-400 font-semibold">· Ward #{ward.wardNumber}</span>
            </h1>
            <p className="mt-1 text-sm text-slate-600 flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
                Ward Engineer: <strong>{ward.assignedOfficialName}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Avg Fix: <strong>{ward.avgResolutionHours}h</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Open Issues: <strong>{ward.openIssuesCount}</strong>
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Top Row: Score Gauge + Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 flex flex-col items-center justify-center py-8">
          <ScoreGauge score={ward.walkabilityScore} label="Current Walkability Score" />
        </Card>

        <Card className="lg:col-span-8">
          <h2 className="text-base font-bold text-slate-900 mb-4">Score Breakdown</h2>
          <div className="space-y-4">
            {breakdownRows.map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium text-slate-700">{row.label}</span>
                  <span className="font-bold text-slate-900">{row.score}/100</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      row.score > 70
                        ? 'bg-emerald-500'
                        : row.score >= 40
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${row.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-4">6-Month Score Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ward.history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#059669"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#059669' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-4">Issues by Category</h2>
          {categoryData.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No issues reported" description="This ward has zero logged issues." />
          )}
        </Card>
      </div>

      {/* Ward Map */}
      <Card>
        <h2 className="text-base font-bold text-slate-900 mb-3">Ward Issue Map</h2>
        <IssueClusterMap
          issues={issues}
          center={[ward.centerLat, ward.centerLng]}
          zoom={14}
          heightClass="h-80"
        />
      </Card>

      {/* Recent Issues */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Recent Issues in {ward.name}</h2>
        {paginatedIssues.length ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedIssues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={issues.length}
              onPageChange={setPage}
            />
          </>
        ) : (
          <EmptyState title="No issues in this ward" description="Walkways here are currently clear!" />
        )}
      </div>
    </div>
  );
}
