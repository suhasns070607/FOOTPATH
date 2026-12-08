import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Camera,
  UserCheck,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  MapPin,
  Trophy,
  CheckCircle2,
  Clock,
  FileText,
  Gauge,
} from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { wardsApi } from '../../api/wardsApi';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ScoreBadge } from '../../components/ScoreGauge';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/EmptyState';

export default function LandingPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const summaryQuery = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => analyticsApi.getSummary(),
  });

  const leaderboardQuery = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => wardsApi.getLeaderboard(),
  });

  const wards = leaderboardQuery.data || [];
  const top5 = wards.slice(0, 5);
  const bottom5 = [...wards].reverse().slice(0, 5);

  const reportHref =
    user?.role === 'official'
      ? '/official/issues'
      : user?.role === 'admin'
      ? '/admin/issues'
      : '/citizen/report';

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-brand-950 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-500/15 px-3.5 py-1 text-xs font-semibold text-brand-300">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {t.landing.heroBadge}
            </span>
            <h1 className="mt-5 text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t.landing.heroTitle}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              {t.landing.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={reportHref}>
                <Button size="lg" variant="primary" className="shadow-lg shadow-brand-900/40">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  {t.landing.ctaReport}
                </Button>
              </Link>
              <Link to="/leaderboard">
                <Button
                  size="lg"
                  variant="secondary"
                  className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                >
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                  {t.landing.ctaLeaderboard}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats Strip */}
      <section aria-label="Bengaluru live walkability statistics" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
        {summaryQuery.isLoading ? (
          <CardSkeleton count={4} />
        ) : summaryQuery.isError ? (
          <ErrorState message={summaryQuery.error?.message} onRetry={summaryQuery.refetch} />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{t.landing.statsTotal}</p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {summaryQuery.data.totalReports}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{t.landing.statsFixed}</p>
                <p className="text-2xl font-extrabold text-emerald-700">
                  {summaryQuery.data.fixedThisMonth}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{t.landing.statsAvgTime}</p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {summaryQuery.data.avgFixHours}h
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <Gauge className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{t.landing.statsCityScore}</p>
                <p className="text-2xl font-extrabold text-brand-700">
                  {summaryQuery.data.cityScore}
                  <span className="text-sm font-semibold text-slate-400">/100</span>
                </p>
              </div>
            </Card>
          </div>
        )}
      </section>

      {/* Top 5 & Bottom 5 Wards Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">BBMP Ward Walkability Snapshot</h2>
            <p className="text-sm text-slate-600 mt-1">
              Live rankings across 25 Bengaluru wards updated from citizen reports and SLA closures.
            </p>
          </div>
          <Link
            to="/leaderboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            {t.landing.viewAllWards} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {leaderboardQuery.isLoading ? (
          <CardSkeleton count={2} />
        ) : leaderboardQuery.isError ? (
          <ErrorState message={leaderboardQuery.error?.message} onRetry={leaderboardQuery.refetch} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  {t.landing.topWards}
                </h3>
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  Best Performers
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {top5.map((ward) => (
                  <li key={ward.id}>
                    <Link
                      to={`/wards/${ward.id}`}
                      className="flex items-center justify-between py-3 hover:bg-slate-50 rounded-lg px-2 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                          #{ward.rank}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{ward.name}</p>
                          <p className="text-xs text-slate-500">
                            Ward #{ward.wardNumber} · {ward.openIssuesCount} open
                          </p>
                        </div>
                      </div>
                      <ScoreBadge score={ward.walkabilityScore} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-red-600" aria-hidden="true" />
                  {t.landing.bottomWards}
                </h3>
                <span className="text-xs font-medium text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full">
                  Priority Focus
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {bottom5.map((ward) => (
                  <li key={ward.id}>
                    <Link
                      to={`/wards/${ward.id}`}
                      className="flex items-center justify-between py-3 hover:bg-slate-50 rounded-lg px-2 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-800">
                          #{ward.rank}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{ward.name}</p>
                          <p className="text-xs text-slate-500">
                            Ward #{ward.wardNumber} · {ward.openIssuesCount} open
                          </p>
                        </div>
                      </div>
                      <ScoreBadge score={ward.walkabilityScore} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </section>

      {/* How it works in 3 steps */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t.landing.howTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">{t.landing.howSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="text-center p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 mb-4">
              <Camera className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{t.landing.step1Title}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.landing.step1Desc}</p>
          </Card>

          <Card className="text-center p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 mb-4">
              <UserCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{t.landing.step2Title}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.landing.step2Desc}</p>
          </Card>

          <Card className="text-center p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 mb-4">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{t.landing.step3Title}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.landing.step3Desc}</p>
          </Card>
        </div>
      </section>
    </div>
  );
}
