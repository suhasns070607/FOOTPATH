import StatusChip from './StatusChip';
import { formatDateTime } from '../utils/date';
import { Check, CircleDot } from 'lucide-react';

const LIFECYCLE_STEPS = ['Reported', 'Assigned', 'In Progress', 'Fixed', 'Verified'];

export function StatusProgressBar({ currentStatus }) {
  if (currentStatus === 'Rejected') {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">Resolution Outcome</span>
        <StatusChip status="Rejected" />
      </div>
    );
  }

  const currentIndex = LIFECYCLE_STEPS.indexOf(currentStatus);

  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-1">
        {LIFECYCLE_STEPS.map((step, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          return (
            <div key={step} className="flex-1 flex flex-col items-center relative">
              {idx > 0 && (
                <div
                  className={`absolute top-3.5 right-1/2 w-full h-0.5 -z-0 ${
                    idx <= currentIndex ? 'bg-brand-500' : 'bg-slate-200'
                  }`}
                />
              )}
              <div
                className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                  isCompleted
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : isCurrent
                    ? 'border-brand-600 bg-white text-brand-700'
                    : 'border-slate-300 bg-white text-slate-400'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isCurrent ? (
                  <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  idx + 1
                )}
              </div>
              <span
                className={`mt-1.5 text-[11px] font-medium text-center leading-tight ${
                  isCurrent ? 'text-brand-800 font-semibold' : 'text-slate-500'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Timeline({ events = [] }) {
  if (!events.length) {
    return <p className="text-sm text-slate-500">No status history recorded yet.</p>;
  }

  return (
    <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5 pl-6">
      {events.map((event) => (
        <li key={event.id} className="relative">
          <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white ring-2 ring-brand-500">
            <span className="h-2 w-2 rounded-full bg-brand-600" />
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusChip status={event.status} size="sm" />
            <time className="text-xs text-slate-500">{formatDateTime(event.timestamp)}</time>
          </div>
          <p className="mt-1.5 text-sm text-slate-700">{event.note}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Updated by <span className="font-semibold text-slate-700">{event.actorName}</span>{' '}
            <span className="capitalize">({event.actorRole})</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
