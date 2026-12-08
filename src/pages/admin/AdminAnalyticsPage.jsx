import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  FileText,
  AlertTriangle,
  ShieldCheck,
  Gauge,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { analyticsApi } from '../../api/analyticsApi';
import { issuesApi } from '../../api/issuesApi';
import { wardsApi } from '../../api/wardsApi';
import { downloadCsv } from '../../utils/csv';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { IssueClusterMap } from '../../components/IssueClusterMap';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

export default function AdminAnalyticsPage() {
  const summaryQuery = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => analyticsApi.getSummary(),
  });

  const issuesQuery = useQuery({
    queryKey: ['admin-heatmap-issues'],
    queryFn: () => issuesApi.list({ limit: 200 }),
  });

  const leaderboardQuery = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => wardsApi.getLeaderboard(),
  });

  function handleExportIssues() {
    const items = issuesQuery.data?.items || [];
    if (!items.length) return;
    downloadCsv(
      'footpathscore-issues.csv',
      ['ID', 'Category', 'Severity', 'Status', 'Ward', 'Address', 'Upvotes', 'Created At', 'SLA Breached'],
      items.map((i) => [
        i.id,
        i.category,
        i.severity,
        i.status,
        i.wardName,
        i.address,
        i.upvotes,
        i.createdAt,
        i.slaBreached ? 'Yes' : 'No',
      ])
    );
    toast.success('Issues CSV downloaded');
  }

  function handleExportLeaderboard() {
    const wards = leaderboardQuery.data || [];
    if (!wards.length) return;
    downloadCsv(
      'footpathscore-leaderboard.csv',
      ['Rank', 'Ward Number', 'Ward Name', 'Score', 'Open Issues', 'Avg Fix Hours', 'SLA Compliance %'],
      wards.map((w) => [
        w.rank,
        w.wardNumber,
        w.name,
        w.walkabilityScore,
        w.openIssuesCount,
        w.avgResolutionHours,
        w.slaCompliancePct,
      ])
    );
    toast.success('Leaderboard CSV downloaded');
  }

  if (summaryQuery.isLoading) {
    return <CardSkeleton count={4} />;
  }

  if (summaryQuery.isError) {
    return <ErrorState message={summaryQuery.error?.message} onRetry={summaryQuery.refetch} />;
  }

  const s = summaryQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">City-Wide Analytics Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            BBMP operational performance, SLA compliance, and ward hazard hotspots.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportIssues}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Issues CSV
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportLeaderboard}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Leaderboard CSV
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Reports</p>
            <p className="text-2xl font-extrabold text-slate-900">{s.totalReports}</p>
            <p className="text-[11px] text-slate-500">{s.openIssues} currently open</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">SLA Compliance</p>
            <p className="text-2xl font-extrabold text-emerald-700">{s.slaCompliancePct}%</p>
            <p className="text-[11px] text-slate-500">Avg fix: {s.avgFixHours}h</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Open SLA Breaches</p>
            <p className="text-2xl font-extrabold text-red-600">{s.slaBreachedCount}</p>
            <p className="text-[11px] text-slate-500">Escalated to Zone Chief</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <Gauge className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">City Walkability Score</p>
            <p className="text-2xl font-extrabold text-brand-700">{s.cityScore}/100</p>
            <p className="text-[11px] text-slate-500">Across 25 wards</p>
          </div>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-4">Issues Over Time</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={s.issuesOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="reported" name="Reported" stroke="#f59e0b" strokeWidth={2.5} />
                <Line type="monotone" dataKey="fixed" name="Fixed" stroke="#059669" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-4">Issues by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.byCategory} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="category" width={135} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Issues" fill="#059669" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-4">Top Wards Comparison</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.wardComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={50} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="score" name="Walkability Score" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Resolution Time Distribution (Histogram)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.resolutionHistogram}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Tickets Closed" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Ward Heatmap */}
      <Card>
        <h2 className="text-base font-bold text-slate-900 mb-3">
          Bengaluru Footpath Hazard Heatmap
        </h2>
        <IssueClusterMap
          issues={issuesQuery.data?.items || []}
          heightClass="h-96"
          showHeatmap
        />
      </Card>
    </div>
  );
}
