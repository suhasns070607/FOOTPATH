import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Table as TableIcon,
  Map as MapIcon,
  TrendingUp,
  TrendingDown,
  Minus,
  ArrowUpRight,
} from 'lucide-react';
import { wardsApi } from '../../api/wardsApi';
import { useDebounce } from '../../hooks/useDebounce';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Tabs from '../../components/ui/Tabs';
import Table from '../../components/ui/Table';
import Pagination from '../../components/ui/Pagination';
import { ScoreBadge } from '../../components/ScoreGauge';
import { WardColoredMap } from '../../components/IssueClusterMap';
import { TableSkeleton } from '../../components/ui/Skeleton';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';

const PAGE_SIZE = 10;

export default function LeaderboardPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [filterMode, setFilterMode] = useState('all'); // all | best | worst
  const [sortBy, setSortBy] = useState('score_desc');
  const [viewMode, setViewMode] = useState('table'); // table | map
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => wardsApi.getLeaderboard(),
  });

  const filtered = useMemo(() => {
    const raw = query.data || [];
    let list = [...raw];

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.trim().toLowerCase();
      list = list.filter(
        (w) => w.name.toLowerCase().includes(q) || String(w.wardNumber).includes(q)
      );
    }

    if (filterMode === 'best') {
      list = list.filter((w) => w.walkabilityScore > 70);
    } else if (filterMode === 'worst') {
      list = list.filter((w) => w.walkabilityScore < 45);
    }

    switch (sortBy) {
      case 'score_asc':
        list.sort((a, b) => a.walkabilityScore - b.walkabilityScore);
        break;
      case 'open_desc':
        list.sort((a, b) => b.openIssuesCount - a.openIssuesCount);
        break;
      case 'res_asc':
        list.sort((a, b) => a.avgResolutionHours - b.avgResolutionHours);
        break;
      case 'name_asc':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        list.sort((a, b) => b.walkabilityScore - a.walkabilityScore);
    }
    return list;
  }, [query.data, debouncedSearch, filterMode, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = [
    {
      key: 'rank',
      header: 'Rank',
      render: (w) => <span className="font-bold text-slate-900">#{w.rank}</span>,
    },
    {
      key: 'name',
      header: 'BBMP Ward',
      render: (w) => (
        <div>
          <Link to={`/wards/${w.id}`} className="font-semibold text-slate-900 hover:text-brand-700">
            {w.name}
          </Link>
          <p className="text-xs text-slate-500">Ward #{w.wardNumber}</p>
        </div>
      ),
    },
    {
      key: 'walkabilityScore',
      header: 'Walkability Score',
      render: (w) => <ScoreBadge score={w.walkabilityScore} showLabel />,
    },
    {
      key: 'openIssuesCount',
      header: 'Open Issues',
      render: (w) => <span className="font-medium text-slate-800">{w.openIssuesCount}</span>,
    },
    {
      key: 'avgResolutionHours',
      header: 'Avg Resolution',
      render: (w) => <span className="text-slate-700">{w.avgResolutionHours} hrs</span>,
    },
    {
      key: 'trendDelta',
      header: 'vs Last Month',
      render: (w) => {
        if (w.trendDelta > 0) {
          return (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />+{w.trendDelta}
            </span>
          );
        }
        if (w.trendDelta < 0) {
          return (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              {w.trendDelta}
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />0
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: '',
      render: (w) => (
        <Link
          to={`/wards/${w.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
        >
          Details <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            BBMP Ward Walkability Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare all Bengaluru wards by resolution speed, open issue density, SLA compliance, and citizen confirmations.
          </p>
        </div>

        <Tabs
          activeTab={viewMode}
          onChange={setViewMode}
          tabs={[
            { id: 'table', label: 'Table View', icon: TableIcon },
            { id: 'map', label: 'Ward Map', icon: MapIcon },
          ]}
        />
      </div>

      {/* Filters Toolbar */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 relative">
            <Input
              label="Search ward"
              placeholder="e.g. Koramangala or 151..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Search className="h-4 w-4 text-slate-400 absolute right-3 top-9 pointer-events-none" />
          </div>

          <div className="md:col-span-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Best / Worst Filter
            </label>
            <Tabs
              activeTab={filterMode}
              onChange={(val) => {
                setFilterMode(val);
                setPage(1);
              }}
              tabs={[
                { id: 'all', label: 'All Wards' },
                { id: 'best', label: 'Best (>70)' },
                { id: 'worst', label: 'Critical (<45)' },
              ]}
            />
          </div>

          <div className="md:col-span-4">
            <Select
              label="Sort by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              options={[
                { value: 'score_desc', label: 'Highest Walkability Score' },
                { value: 'score_asc', label: 'Lowest Walkability Score' },
                { value: 'open_desc', label: 'Most Open Issues' },
                { value: 'res_asc', label: 'Fastest Resolution Time' },
                { value: 'name_asc', label: 'Ward Name (A–Z)' },
              ]}
            />
          </div>
        </div>
      </Card>

      {query.isLoading ? (
        <TableSkeleton rows={8} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={query.refetch} />
      ) : viewMode === 'map' ? (
        <Card padding="p-3">
          <WardColoredMap wards={filtered} />
          <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-emerald-600" /> Good (&gt;70)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-amber-500" /> Moderate (40–70)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-red-600" /> Critical (&lt;40)
            </span>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <Table
            columns={columns}
            data={paginated}
            emptyState={
              <EmptyState
                title="No matching wards"
                description="Try clearing your search term or switching the Best/Worst filter."
              />
            }
          />
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
