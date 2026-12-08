import { DEMO_USERS, INITIAL_WARDS, INITIAL_ISSUES } from './data';
import { SLA_HOURS_BY_SEVERITY } from '../utils/constants';
import { computeWalkabilityScore } from '../utils/score';
import { haversineDistanceMeters } from '../utils/geo';

// In-memory stateful mock database for the running session.
// Refreshing the browser resets to initial state unless persisted in sessionStorage,
// while auth access token stays strictly in JS memory (never localStorage).
const db = {
  users: structuredClone(DEMO_USERS),
  wards: structuredClone(INITIAL_WARDS),
  issues: structuredClone(INITIAL_ISSUES),
  currentUserId: null,
};

export function simulateLatency(minMs = 300, maxMs = 650) {
  const ms = Math.floor(minMs + Math.random() * (maxMs - minMs));
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function maybeSimulateTransientError() {
  // Optional chaos hook via query param ?mock_error=1; kept subtle (1% random or disabled)
  if (typeof window !== 'undefined' && window.location.search.includes('mock_error=1')) {
    throw new Error('Simulated network timeout. Please retry.');
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password: _pw, ...rest } = user;
  return rest;
}

export function computeWardMetrics(ward, issues) {
  const wardIssues = issues.filter((i) => i.wardId === ward.id);
  const openIssues = wardIssues.filter((i) => !['Fixed', 'Verified', 'Rejected'].includes(i.status));
  const resolvedIssues = wardIssues.filter((i) => ['Fixed', 'Verified'].includes(i.status));
  const avgResolutionHours =
    resolvedIssues.length > 0
      ? Math.round(
          resolvedIssues.reduce((acc, i) => {
            const diff = new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime();
            return acc + Math.max(1, diff / 3600000);
          }, 0) / resolvedIssues.length
        )
      : 48;

  const totalWithSla = wardIssues.length || 1;
  const slaMetCount = wardIssues.filter((i) => !i.slaBreached).length;
  const slaCompliancePct = Math.round((slaMetCount / totalWithSla) * 100);

  // Recompute dynamic score using the documented formula:
  // 40% resolution speed + 25% issue density per km + 20% SLA compliance + 15% citizen-confirmed fixes
  const resolutionSpeedScore = Math.max(20, Math.min(98, Math.round(110 - avgResolutionHours)));
  const densityPerKm = openIssues.length / Math.max(1, ward.roadLengthKm);
  const densityScore = Math.max(15, Math.min(98, Math.round(95 - densityPerKm * 180)));
  const slaComplianceScore = Math.max(20, Math.min(98, slaCompliancePct));
  const verifiedCount = wardIssues.filter((i) => i.status === 'Verified').length;
  const citizenFeedbackScore =
    resolvedIssues.length > 0
      ? Math.max(30, Math.min(98, Math.round(45 + (verifiedCount / resolvedIssues.length) * 52)))
      : ward.breakdown.citizenFeedbackScore;

  // Blend slightly with ward's baseline profile so rankings reflect realistic Bengaluru tiers
  const blended = {
    resolutionSpeedScore: Math.round(ward.breakdown.resolutionSpeedScore * 0.65 + resolutionSpeedScore * 0.35),
    densityScore: Math.round(ward.breakdown.densityScore * 0.65 + densityScore * 0.35),
    slaComplianceScore: Math.round(ward.breakdown.slaComplianceScore * 0.65 + slaComplianceScore * 0.35),
    citizenFeedbackScore: Math.round(ward.breakdown.citizenFeedbackScore * 0.65 + citizenFeedbackScore * 0.35),
  };

  const walkabilityScore = computeWalkabilityScore(blended);
  const official = db.users.find((u) => u.id === ward.assignedOfficialId);

  return {
    ...ward,
    walkabilityScore,
    breakdown: blended,
    openIssuesCount: openIssues.length,
    totalIssuesCount: wardIssues.length,
    fixedIssuesCount: resolvedIssues.length,
    avgResolutionHours,
    slaCompliancePct,
    assignedOfficialName: official ? official.name : 'Unassigned',
  };
}

export function getMockDb() {
  return db;
}

export function createMockIssue(payload, currentUser) {
  const ward = db.wards.find((w) => w.id === payload.wardId) || db.wards[0];
  const official = db.users.find((u) => u.id === ward.assignedOfficialId) || db.users.find((u) => u.role === 'official');
  const nextNum = 1001 + db.issues.length;
  const now = new Date().toISOString();
  const slaHours = SLA_HOURS_BY_SEVERITY[payload.severity] || 72;
  const slaDeadline = new Date(Date.now() + slaHours * 3600000).toISOString();

  const newIssue = {
    id: `FP-${nextNum}`,
    title: `${payload.category} near ${payload.address.split(',')[0] || ward.name}`,
    category: payload.category,
    severity: payload.severity,
    status: official ? 'Assigned' : 'Reported',
    description: payload.description,
    wardId: ward.id,
    wardName: ward.name,
    address: payload.address,
    lat: Number(payload.lat),
    lng: Number(payload.lng),
    beforePhotoUrl: payload.photoPreviewUrl || `https://picsum.photos/seed/fp-new-${nextNum}/800/560`,
    afterPhotoUrl: null,
    affects: payload.affects || [],
    reportedBy: currentUser.id,
    reporterName: currentUser.name,
    assignedTo: official ? official.id : null,
    assignedOfficialName: official ? official.name : null,
    upvotes: 1,
    upvotedBy: [currentUser.id],
    createdAt: now,
    updatedAt: now,
    resolvedAt: null,
    slaDeadline,
    slaBreached: false,
    escalatedTo: null,
    workNotes: '',
    rejectionReason: '',
    citizenConfirmed: false,
    citizenConfirmComment: '',
    comments: [],
    auditLogs: [
      {
        id: `aud-${nextNum}-1`,
        issueId: `FP-${nextNum}`,
        status: 'Reported',
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        note: 'Citizen submitted footpath issue report.',
        timestamp: now,
      },
      ...(official
        ? [
            {
              id: `aud-${nextNum}-2`,
              issueId: `FP-${nextNum}`,
              status: 'Assigned',
              actorId: 'system',
              actorName: 'BBMP Auto-Router',
              actorRole: 'admin',
              note: `Assigned to ${official.name} (${ward.name}).`,
              timestamp: now,
            },
          ]
        : []),
    ],
  };

  db.issues.unshift(newIssue);
  return { issue: newIssue, slaHours };
}

export function findNearbyIssues(lat, lng, radiusMeters = 50) {
  return db.issues
    .filter((issue) => !['Fixed', 'Verified', 'Rejected'].includes(issue.status))
    .map((issue) => ({
      ...issue,
      distanceMeters: haversineDistanceMeters(lat, lng, issue.lat, issue.lng),
    }))
    .filter((issue) => issue.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}
