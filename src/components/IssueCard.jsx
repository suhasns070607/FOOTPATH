import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, ArrowRight } from 'lucide-react';
import StatusChip, { SeverityBadge, SlaBadge } from './StatusChip';
import { timeAgo } from '../utils/date';

export default function IssueCard({ issue, linkTo, actionSlot }) {
  const target = linkTo || `/issues/${issue.id}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link to={target} className="relative block h-44 w-full overflow-hidden bg-slate-100">
        <img
          src={issue.beforePhotoUrl}
          alt={`${issue.category} in ${issue.wardName}`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <StatusChip status={issue.status} size="sm" />
        </div>
        <span className="absolute bottom-2.5 right-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-bold text-white">
          {issue.id}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <SeverityBadge severity={issue.severity} />
          <span className="text-xs text-slate-500">{timeAgo(issue.createdAt)}</span>
        </div>

        <Link to={target} className="text-base font-bold text-slate-900 hover:text-brand-700 line-clamp-1">
          {issue.category}
        </Link>

        <p className="mt-1 text-xs text-slate-600 line-clamp-2 flex-1">{issue.description}</p>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">
            {issue.wardName} · {issue.address}
          </span>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <SlaBadge issue={issue} />
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <ThumbsUp className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {issue.upvotes}
            </span>
            <Link
              to={target}
              className="inline-flex items-center gap-1 text-brand-700 hover:underline ml-1"
            >
              Details <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {actionSlot && <div className="mt-3 pt-3 border-t border-slate-100">{actionSlot}</div>}
      </div>
    </article>
  );
}
