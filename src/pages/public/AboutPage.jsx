import { Link } from 'react-router-dom';
import { Calculator, Clock, Camera, ShieldCheck, ArrowRight } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { ScoreBadge } from '../../components/ScoreGauge';

const WEIGHTS = [
  {
    title: 'Resolution Speed',
    weight: '40%',
    desc: 'Measures how fast ward engineers resolve open tickets from assignment to uploaded after-photo.',
    icon: Clock,
  },
  {
    title: 'Issue Density per km',
    weight: '25%',
    desc: 'Normalizes open footpath hazards against total arterial & sub-arterial road length in the ward.',
    icon: Calculator,
  },
  {
    title: 'SLA Compliance',
    weight: '20%',
    desc: 'Percentage of tickets closed before their severity SLA deadline (High: 24h, Medium: 72h, Low: 120h).',
    icon: ShieldCheck,
  },
  {
    title: 'Citizen-Confirmed Fixes',
    weight: '15%',
    desc: 'Share of official repairs confirmed as safe and walkable on the ground by citizens.',
    icon: Camera,
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold text-slate-900">
          How the Ward Walkability Score Works
        </h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed">
          Every BBMP ward receives a transparent score from <strong>0 to 100</strong> computed from four weighted civic performance signals. Citizens can audit every input directly from public ward dashboards.
        </p>
      </div>

      {/* Formula Highlight */}
      <Card className="bg-slate-900 text-white border-slate-800 p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-400">
          Walkability Formula
        </p>
        <p className="mt-3 text-lg sm:text-2xl font-bold leading-snug">
          Score = (0.40 × Resolution Speed) + (0.25 × Issue Density) + (0.20 × SLA Compliance) + (0.15 × Citizen Confirmations)
        </p>
      </Card>

      {/* Weight Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {WEIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="flex gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                    {item.weight}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Score Tiers & SLAs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-3">Score Tiers</h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <ScoreBadge score={84} showLabel />
              <span className="text-slate-600">Score &gt; 70 · Safe, well-maintained walkways</span>
            </div>
            <div className="flex items-center justify-between">
              <ScoreBadge score={56} showLabel />
              <span className="text-slate-600">Score 40–70 · Moderate hazards & delays</span>
            </div>
            <div className="flex items-center justify-between">
              <ScoreBadge score={32} showLabel />
              <span className="text-slate-600">Score &lt; 40 · Critical pedestrian risk</span>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-3">Severity SLA Targets</h2>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-center justify-between">
              <span className="font-semibold text-red-700">High Severity (Open manholes, major blocks)</span>
              <span className="font-bold">24 hours</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="font-semibold text-amber-700">Medium Severity (Broken slabs, parked vehicles)</span>
              <span className="font-bold">72 hours</span>
            </li>
            <li className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Low Severity (Minor debris, faded markings)</span>
              <span className="font-bold">120 hours</span>
            </li>
          </ul>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/leaderboard">
          <Button variant="primary">
            Explore Ward Leaderboard <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link to="/map">
          <Button variant="secondary">View Live Issue Map</Button>
        </Link>
      </div>
    </div>
  );
}
