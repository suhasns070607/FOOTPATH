import { computeWalkabilityScore } from '../utils/score';
import {
  ISSUE_CATEGORIES,
  ISSUE_SEVERITIES,
  SLA_HOURS_BY_SEVERITY,
  AFFECTS_OPTIONS,
} from '../utils/constants';

export const DEMO_USERS = [
  {
    id: 'u-citizen-1',
    name: 'Ananya Rao',
    email: 'citizen@footpath.in',
    password: 'Citizen@123',
    role: 'citizen',
    wardId: 'w-151',
    active: true,
    joinedAt: '2026-04-12T09:00:00.000Z',
  },
  {
    id: 'u-official-1',
    name: 'Er. Rajesh Kumar',
    email: 'official@footpath.in',
    password: 'Official@123',
    role: 'official',
    wardId: 'w-151',
    active: true,
    joinedAt: '2025-11-05T08:30:00.000Z',
  },
  {
    id: 'u-admin-1',
    name: 'Meera Nair',
    email: 'admin@footpath.in',
    password: 'Admin@123',
    role: 'admin',
    wardId: 'w-111',
    active: true,
    joinedAt: '2025-06-01T10:00:00.000Z',
  },
  {
    id: 'u-official-2',
    name: 'Er. Kavitha Gowda',
    email: 'kavitha.gowda@bbmp.gov.in',
    password: 'Official@123',
    role: 'official',
    wardId: 'w-080',
    active: true,
    joinedAt: '2025-10-15T08:00:00.000Z',
  },
  {
    id: 'u-official-3',
    name: 'Er. Suresh Babu',
    email: 'suresh.babu@bbmp.gov.in',
    password: 'Official@123',
    role: 'official',
    wardId: 'w-170',
    active: true,
    joinedAt: '2025-09-20T08:00:00.000Z',
  },
  {
    id: 'u-official-4',
    name: 'Er. Deepa Kulkarni',
    email: 'deepa.k@bbmp.gov.in',
    password: 'Official@123',
    role: 'official',
    wardId: 'w-065',
    active: true,
    joinedAt: '2025-12-01T08:00:00.000Z',
  },
  {
    id: 'u-citizen-2',
    name: 'Vikram Hegde',
    email: 'vikram.hegde@gmail.com',
    password: 'Citizen@123',
    role: 'citizen',
    wardId: 'w-080',
    active: true,
    joinedAt: '2026-06-18T11:20:00.000Z',
  },
  {
    id: 'u-citizen-3',
    name: 'Farhana Begum',
    email: 'farhana@gmail.com',
    password: 'Citizen@123',
    role: 'citizen',
    wardId: 'w-170',
    active: true,
    joinedAt: '2026-07-03T14:45:00.000Z',
  },
  {
    id: 'u-citizen-4',
    name: 'Karthik Shetty',
    email: 'karthik.s@yahoo.com',
    password: 'Citizen@123',
    role: 'citizen',
    wardId: 'w-084',
    active: false,
    joinedAt: '2026-05-09T16:10:00.000Z',
  },
];

const RAW_WARDS = [
  { id: 'w-151', number: 151, name: 'Koramangala', centerLat: 12.9352, centerLng: 77.6245, roadKm: 42, officialId: 'u-official-1', baseScores: [82, 76, 84, 86], trendDelta: 4 },
  { id: 'w-080', number: 80, name: 'Indiranagar', centerLat: 12.9784, centerLng: 77.6408, roadKm: 38, officialId: 'u-official-2', baseScores: [86, 80, 88, 90], trendDelta: 5 },
  { id: 'w-170', number: 170, name: 'Jayanagar', centerLat: 12.9308, centerLng: 77.5838, roadKm: 46, officialId: 'u-official-3', baseScores: [88, 84, 85, 89], trendDelta: 3 },
  { id: 'w-065', number: 65, name: 'Malleshwaram', centerLat: 13.0035, centerLng: 77.5710, roadKm: 35, officialId: 'u-official-4', baseScores: [79, 75, 81, 82], trendDelta: 2 },
  { id: 'w-084', number: 84, name: 'Whitefield', centerLat: 12.9698, centerLng: 77.7500, roadKm: 64, officialId: 'u-official-2', baseScores: [42, 34, 40, 48], trendDelta: -4 },
  { id: 'w-174', number: 174, name: 'HSR Layout', centerLat: 12.9121, centerLng: 77.6446, roadKm: 52, officialId: 'u-official-1', baseScores: [74, 71, 76, 78], trendDelta: 6 },
  { id: 'w-154', number: 154, name: 'Basavanagudi', centerLat: 12.9406, centerLng: 77.5738, roadKm: 33, officialId: 'u-official-3', baseScores: [84, 79, 82, 85], trendDelta: 2 },
  { id: 'w-004', number: 4, name: 'Yelahanka', centerLat: 13.1007, centerLng: 77.5963, roadKm: 58, officialId: 'u-official-4', baseScores: [54, 58, 52, 60], trendDelta: 1 },
  { id: 'w-035', number: 35, name: 'Sadashivanagar', centerLat: 13.0068, centerLng: 77.5813, roadKm: 28, officialId: 'u-official-4', baseScores: [90, 88, 92, 91], trendDelta: 2 },
  { id: 'w-092', number: 92, name: 'Shivajinagar', centerLat: 12.9857, centerLng: 77.6057, roadKm: 31, officialId: 'u-official-2', baseScores: [36, 28, 34, 42], trendDelta: -3 },
  { id: 'w-099', number: 99, name: 'Rajajinagar', centerLat: 12.9982, centerLng: 77.5530, roadKm: 44, officialId: 'u-official-4', baseScores: [68, 65, 70, 72], trendDelta: 3 },
  { id: 'w-176', number: 176, name: 'BTM Layout', centerLat: 12.9166, centerLng: 77.6101, roadKm: 40, officialId: 'u-official-1', baseScores: [52, 46, 55, 58], trendDelta: -2 },
  { id: 'w-178', number: 178, name: 'JP Nagar', centerLat: 12.9063, centerLng: 77.5857, roadKm: 49, officialId: 'u-official-3', baseScores: [72, 68, 70, 75], trendDelta: 4 },
  { id: 'w-162', number: 162, name: 'Banashankari', centerLat: 12.9255, centerLng: 77.5468, roadKm: 47, officialId: 'u-official-3', baseScores: [62, 60, 64, 66], trendDelta: 1 },
  { id: 'w-085', number: 85, name: 'Marathahalli', centerLat: 12.9592, centerLng: 77.6974, roadKm: 55, officialId: 'u-official-2', baseScores: [33, 29, 31, 38], trendDelta: -5 },
  { id: 'w-150', number: 150, name: 'Bellandur', centerLat: 12.9259, centerLng: 77.6762, roadKm: 60, officialId: 'u-official-1', baseScores: [31, 26, 30, 35], trendDelta: -6 },
  { id: 'w-021', number: 21, name: 'Hebbal', centerLat: 13.0358, centerLng: 77.5970, roadKm: 43, officialId: 'u-official-4', baseScores: [58, 55, 60, 62], trendDelta: 2 },
  { id: 'w-123', number: 123, name: 'Vijayanagar', centerLat: 12.9719, centerLng: 77.5327, roadKm: 39, officialId: 'u-official-4', baseScores: [66, 62, 68, 70], trendDelta: 1 },
  { id: 'w-090', number: 90, name: 'Ulsoor', centerLat: 12.9817, centerLng: 77.6285, roadKm: 32, officialId: 'u-official-2', baseScores: [61, 58, 63, 64], trendDelta: -1 },
  { id: 'w-078', number: 78, name: 'Frazer Town', centerLat: 12.9968, centerLng: 77.6130, roadKm: 30, officialId: 'u-official-2', baseScores: [69, 64, 72, 71], trendDelta: 3 },
  { id: 'w-112', number: 112, name: 'Domlur', centerLat: 12.9610, centerLng: 77.6387, roadKm: 29, officialId: 'u-official-1', baseScores: [76, 72, 75, 79], trendDelta: 4 },
  { id: 'w-191', number: 191, name: 'Electronic City', centerLat: 12.8452, centerLng: 77.6602, roadKm: 66, officialId: 'u-official-1', baseScores: [38, 35, 36, 42], trendDelta: -3 },
  { id: 'w-052', number: 52, name: 'KR Puram', centerLat: 13.0012, centerLng: 77.6961, roadKm: 54, officialId: 'u-official-2', baseScores: [35, 30, 32, 40], trendDelta: -2 },
  { id: 'w-038', number: 38, name: 'Peenya', centerLat: 13.0285, centerLng: 77.5197, roadKm: 50, officialId: 'u-official-4', baseScores: [45, 41, 44, 50], trendDelta: 1 },
  { id: 'w-111', number: 111, name: 'Shantinagar', centerLat: 12.9570, centerLng: 77.5960, roadKm: 34, officialId: 'u-official-1', baseScores: [73, 70, 74, 77], trendDelta: 2 },
];

const MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const INITIAL_WARDS = RAW_WARDS.map((w) => {
  const [res, dens, sla, feed] = w.baseScores;
  const score = computeWalkabilityScore({
    resolutionSpeedScore: res,
    densityScore: dens,
    slaComplianceScore: sla,
    citizenFeedbackScore: feed,
  });
  const history = MONTHS.map((month, idx) => {
    const offset = Math.round(((idx - 5) * w.trendDelta) / 2);
    return {
      month,
      score: Math.max(15, Math.min(98, score - offset)),
    };
  });
  return {
    id: w.id,
    wardNumber: w.number,
    name: w.name,
    centerLat: w.centerLat,
    centerLng: w.centerLng,
    roadLengthKm: w.roadKm,
    assignedOfficialId: w.officialId,
    trendDelta: w.trendDelta,
    breakdown: {
      resolutionSpeedScore: res,
      densityScore: dens,
      slaComplianceScore: sla,
      citizenFeedbackScore: feed,
    },
    walkabilityScore: score,
    history,
  };
});

const STREET_NAMES = [
  '80 Feet Road',
  '100 Feet Road',
  '12th Main',
  '5th Block Cross',
  'CMH Road',
  'Sampige Road',
  'Outer Ring Road Service Lane',
  '27th Main Road',
  '9th Block Main',
  'Double Road',
  'Residency Cross',
  '1st Stage Link Road',
];

const DESCRIPTIONS = [
  'Broken concrete footpath slabs exposing sharp rebar near bus stop. Pedestrians forced onto carriageway.',
  'Street vendor carts and stacked crates blocking the entire 1.8m pedestrian walkway.',
  'Two-wheelers parked continuously along the tactile paving stretch outside commercial complex.',
  'Uncovered stormwater drain chamber in the middle of the footpath; severe hazard after dusk.',
  'Missing footpath pavement for 60 meters forcing school children to walk on main traffic lane.',
  'Construction debris and gravel dumped on the footpath for over a week.',
  'Three consecutive LED street lights non-functional leaving walkway pitch dark at night.',
  'Tree roots have heaved up paving blocks creating a dangerous trip hazard for senior citizens.',
];

// Deterministic pseudo-random helper so initial dataset stays stable
function seeded(i) {
  const x = Math.sin(i * 9973 + 17) * 10000;
  return x - Math.floor(x);
}

const STATUS_POOL = [
  'Reported',
  'Reported',
  'Assigned',
  'Assigned',
  'In Progress',
  'In Progress',
  'Fixed',
  'Verified',
  'Verified',
  'Rejected',
];

const NOW = new Date('2026-12-08T09:00:00.000Z').getTime();

export const INITIAL_ISSUES = Array.from({ length: 82 }, (_, idx) => {
  const num = idx + 1;
  const ward = INITIAL_WARDS[idx % INITIAL_WARDS.length];
  const category = ISSUE_CATEGORIES[idx % ISSUE_CATEGORIES.length];
  const severity = ISSUE_SEVERITIES[(idx * 7) % ISSUE_SEVERITIES.length];
  let status = STATUS_POOL[idx % STATUS_POOL.length];
  if (idx < 6) {
    // Ensure Koramangala & Indiranagar have fresh actionable items for demos
    status = ['Reported', 'Assigned', 'In Progress', 'Fixed', 'Verified', 'Assigned'][idx];
  }

  // Slight coordinate offsets around ward center (first two share near-identical coordinates for duplicate demo)
  const latJitter = idx < 2 ? 0.0001 : (seeded(idx + 1) - 0.5) * 0.016;
  const lngJitter = idx < 2 ? 0.0001 : (seeded(idx + 101) - 0.5) * 0.016;
  const lat = Number((ward.centerLat + latJitter).toFixed(6));
  const lng = Number((ward.centerLng + lngJitter).toFixed(6));

  const ageHours = Math.round(6 + seeded(idx + 201) * 28 * 24); // 6h to 28 days old
  const createdAt = new Date(NOW - ageHours * 3600000).toISOString();
  const slaHours = SLA_HOURS_BY_SEVERITY[severity];
  const slaDeadline = new Date(new Date(createdAt).getTime() + slaHours * 3600000).toISOString();

  const isClosed = ['Fixed', 'Verified', 'Rejected'].includes(status);
  const resolvedHours = isClosed ? Math.round(10 + seeded(idx + 301) * 70) : null;
  const resolvedAt = resolvedHours
    ? new Date(Math.min(NOW - 3600000, new Date(createdAt).getTime() + resolvedHours * 3600000)).toISOString()
    : null;

  const slaBreached = isClosed
    ? new Date(resolvedAt).getTime() > new Date(slaDeadline).getTime()
    : NOW > new Date(slaDeadline).getTime();

  const reporter = DEMO_USERS.filter((u) => u.role === 'citizen')[idx % 4];
  const official =
    DEMO_USERS.find((u) => u.id === ward.assignedOfficialId) ||
    DEMO_USERS.find((u) => u.role === 'official');

  const street = STREET_NAMES[idx % STREET_NAMES.length];
  const address = `${10 + (idx % 90)}, ${street}, ${ward.name}, Bengaluru`;

  const affects = [];
  if (idx % 2 === 0) affects.push(AFFECTS_OPTIONS[0]);
  if (idx % 3 === 0) affects.push(AFFECTS_OPTIONS[1]);
  if (idx % 4 === 0) affects.push(AFFECTS_OPTIONS[2]);

  const auditLogs = [
    {
      id: `aud-${num}-1`,
      issueId: `FP-${1000 + num}`,
      status: 'Reported',
      actorId: reporter.id,
      actorName: reporter.name,
      actorRole: 'citizen',
      note: 'Citizen submitted footpath issue report with geo-tagged photo.',
      timestamp: createdAt,
    },
  ];

  if (status !== 'Reported') {
    auditLogs.push({
      id: `aud-${num}-2`,
      issueId: `FP-${1000 + num}`,
      status: 'Assigned',
      actorId: 'u-admin-1',
      actorName: 'Meera Nair',
      actorRole: 'admin',
      note: `Auto-routed to ${official.name} (${ward.name}).`,
      timestamp: new Date(new Date(createdAt).getTime() + 2 * 3600000).toISOString(),
    });
  }

  if (['In Progress', 'Fixed', 'Verified'].includes(status)) {
    auditLogs.push({
      id: `aud-${num}-3`,
      issueId: `FP-${1000 + num}`,
      status: 'In Progress',
      actorId: official.id,
      actorName: official.name,
      actorRole: 'official',
      note: 'Field crew inspected site and scheduled concrete slab / clearance crew.',
      timestamp: new Date(new Date(createdAt).getTime() + 8 * 3600000).toISOString(),
    });
  }

  if (['Fixed', 'Verified'].includes(status)) {
    auditLogs.push({
      id: `aud-${num}-4`,
      issueId: `FP-${1000 + num}`,
      status: 'Fixed',
      actorId: official.id,
      actorName: official.name,
      actorRole: 'official',
      note: 'Repairs completed and after-photo uploaded for citizen verification.',
      timestamp: resolvedAt,
    });
  }

  if (status === 'Verified') {
    auditLogs.push({
      id: `aud-${num}-5`,
      issueId: `FP-${1000 + num}`,
      status: 'Verified',
      actorId: reporter.id,
      actorName: reporter.name,
      actorRole: 'citizen',
      note: 'Citizen verified that the footpath is clear and safe to walk.',
      timestamp: new Date(new Date(resolvedAt).getTime() + 4 * 3600000).toISOString(),
    });
  }

  if (status === 'Rejected') {
    auditLogs.push({
      id: `aud-${num}-r`,
      issueId: `FP-${1000 + num}`,
      status: 'Rejected',
      actorId: official.id,
      actorName: official.name,
      actorRole: 'official',
      note: 'Marked as outside BBMP footpath ROW (private gated driveway).',
      timestamp: resolvedAt,
    });
  }

  const comments = [
    {
      id: `c-${num}-1`,
      authorId: reporter.id,
      authorName: reporter.name,
      authorRole: reporter.role,
      text: 'Walked past this morning around 8:30 AM — very difficult for commuters heading to the metro.',
      createdAt: new Date(new Date(createdAt).getTime() + 3600000).toISOString(),
    },
  ];
  if (['Fixed', 'Verified'].includes(status)) {
    comments.push({
      id: `c-${num}-2`,
      authorId: official.id,
      authorName: official.name,
      authorRole: official.role,
      text: 'New precast slabs laid and debris cleared. Please confirm on the ground.',
      createdAt: resolvedAt,
    });
  }

  return {
    id: `FP-${1000 + num}`,
    title: `${category} on ${street}`,
    category,
    severity,
    status,
    description: DESCRIPTIONS[idx % DESCRIPTIONS.length],
    wardId: ward.id,
    wardName: ward.name,
    address,
    lat,
    lng,
    beforePhotoUrl: `https://picsum.photos/seed/fp-before-${num}/800/560`,
    afterPhotoUrl: ['Fixed', 'Verified'].includes(status)
      ? `https://picsum.photos/seed/fp-after-${num}/800/560`
      : null,
    affects,
    reportedBy: reporter.id,
    reporterName: reporter.name,
    assignedTo: status === 'Reported' ? null : official.id,
    assignedOfficialName: status === 'Reported' ? null : official.name,
    upvotes: 2 + Math.floor(seeded(idx + 401) * 38),
    upvotedBy: idx % 3 === 0 ? ['u-citizen-1'] : [],
    createdAt,
    updatedAt: resolvedAt || createdAt,
    resolvedAt,
    slaDeadline,
    slaBreached,
    escalatedTo: !isClosed && slaBreached ? 'Chief Engineer (BBMP East/South Zone)' : null,
    workNotes: ['In Progress', 'Fixed', 'Verified'].includes(status)
      ? 'Deployed 4-member civil maintenance crew with precast tactile tiles.'
      : '',
    rejectionReason:
      status === 'Rejected'
        ? 'Location falls within private property setback rather than public BBMP ROW.'
        : '',
    citizenConfirmed: status === 'Verified',
    citizenConfirmComment:
      status === 'Verified' ? 'Confirmed — slabs are level and tactile tiles restored.' : '',
    comments,
    auditLogs,
  };
});
