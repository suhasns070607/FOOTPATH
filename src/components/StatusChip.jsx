import {
  AlertCircle,
  UserCheck,
  Wrench,
  CheckCircle2,
  ShieldCheck,
  XCircle,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { STATUS_META, SEVERITY_META } from '../utils/constants';
import { getSlaInfo } from '../utils/date';

const ICONS = {
  AlertCircle,
  UserCheck,
  Wrench,
  CheckCircle2,
  ShieldCheck,
  XCircle,
};

export default function StatusChip({ status, size = 'md' }) {
  const meta = STATUS_META[status] || STATUS_META.Reported;
  const Icon = ICONS[meta.icon] || AlertCircle;
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${meta.bgClass} ${sizeClass}`}
    >
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const meta = SEVERITY_META[severity] || SEVERITY_META.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.bgClass}`}
    >
      <span>{meta.label}</span>
    </span>
  );
}

export function SlaBadge({ issue }) {
  const sla = getSlaInfo(issue);
  if (sla.status === 'breached') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{sla.label}</span>
      </span>
    );
  }
  if (sla.status === 'due_soon') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Due soon: {sla.label}</span>
      </span>
    );
  }
  if (sla.status === 'closed') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
          sla.isBreached
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}
      >
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{sla.label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      <span>SLA: {sla.label}</span>
    </span>
  );
}
