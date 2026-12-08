export function computeWalkabilityScore({
  resolutionSpeedScore = 0,
  densityScore = 0,
  slaComplianceScore = 0,
  citizenFeedbackScore = 0,
}) {
  const weighted =
    resolutionSpeedScore * 0.4 +
    densityScore * 0.25 +
    slaComplianceScore * 0.2 +
    citizenFeedbackScore * 0.15;
  return Math.max(0, Math.min(100, Math.round(weighted)));
}

export function getScoreTier(score) {
  if (score > 70) {
    return {
      tier: 'good',
      label: 'Walkable',
      stroke: '#059669',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      textClass: 'text-emerald-700',
      fillClass: 'bg-emerald-500',
    };
  }
  if (score >= 40) {
    return {
      tier: 'moderate',
      label: 'Needs Attention',
      stroke: '#d97706',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      textClass: 'text-amber-700',
      fillClass: 'bg-amber-500',
    };
  }
  return {
    tier: 'poor',
    label: 'Critical',
    stroke: '#dc2626',
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
    textClass: 'text-red-700',
    fillClass: 'bg-red-500',
  };
}
