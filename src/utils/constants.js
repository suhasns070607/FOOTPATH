export const ISSUE_CATEGORIES = [
  'Encroachment',
  'Broken slab or pothole',
  'Parked vehicles',
  'Missing footpath',
  'Open manhole or drain',
  'Garbage or debris',
  'Poor lighting',
  'Other',
];

export const ISSUE_SEVERITIES = ['Low', 'Medium', 'High'];

export const ISSUE_STATUSES = [
  'Reported',
  'Assigned',
  'In Progress',
  'Fixed',
  'Verified',
  'Rejected',
];

export const AFFECTS_OPTIONS = [
  'Elderly',
  'Wheelchair users',
  'School children',
];

export const SLA_HOURS_BY_SEVERITY = {
  High: 24,
  Medium: 72,
  Low: 120,
};

export const STATUS_META = {
  Reported: {
    label: 'Reported',
    color: '#ef4444', // red-500
    bgClass: 'bg-red-50 text-red-700 border-red-200',
    dotClass: 'bg-red-500',
    icon: 'AlertCircle',
  },
  Assigned: {
    label: 'Assigned',
    color: '#f59e0b', // amber-500
    bgClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    icon: 'UserCheck',
  },
  'In Progress': {
    label: 'In Progress',
    color: '#3b82f6', // blue-500
    bgClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-500',
    icon: 'Wrench',
  },
  Fixed: {
    label: 'Fixed',
    color: '#10b981', // emerald-500
    bgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    icon: 'CheckCircle2',
  },
  Verified: {
    label: 'Verified',
    color: '#047857', // emerald-700
    bgClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dotClass: 'bg-emerald-700',
    icon: 'ShieldCheck',
  },
  Rejected: {
    label: 'Rejected',
    color: '#64748b', // slate-500
    bgClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-500',
    icon: 'XCircle',
  },
};

export const SEVERITY_META = {
  High: {
    label: 'High',
    bgClass: 'bg-red-50 text-red-700 border-red-200',
  },
  Medium: {
    label: 'Medium',
    bgClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  Low: {
    label: 'Low',
    bgClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const BENGALURU_CENTER = [12.9716, 77.5946];
