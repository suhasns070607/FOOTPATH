export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(iso) {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function getSlaInfo(issue) {
  if (!issue) {
    return { status: 'ok', label: '—', hoursRemaining: 0, isBreached: false };
  }
  if (['Fixed', 'Verified', 'Rejected'].includes(issue.status)) {
    return {
      status: 'closed',
      label: issue.slaBreached ? 'Closed (SLA Breached)' : 'Closed within SLA',
      hoursRemaining: 0,
      isBreached: Boolean(issue.slaBreached),
    };
  }
  const deadline = new Date(issue.slaDeadline).getTime();
  const diffHours = (deadline - Date.now()) / 3600000;
  if (diffHours <= 0) {
    const overdue = Math.abs(Math.round(diffHours));
    return {
      status: 'breached',
      label: overdue >= 24 ? `SLA breached (${Math.round(overdue / 24)}d overdue)` : `SLA breached (${overdue}h overdue)`,
      hoursRemaining: diffHours,
      isBreached: true,
    };
  }
  if (diffHours <= 12) {
    return {
      status: 'due_soon',
      label: `${Math.ceil(diffHours)}h left`,
      hoursRemaining: diffHours,
      isBreached: false,
    };
  }
  const days = Math.floor(diffHours / 24);
  const remHours = Math.round(diffHours % 24);
  return {
    status: 'ok',
    label: days > 0 ? `${days}d ${remHours}h left` : `${Math.round(diffHours)}h left`,
    hoursRemaining: diffHours,
    isBreached: false,
  };
}
