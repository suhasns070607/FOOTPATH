import apiClient, { USE_MOCK } from './client';
import { getMockDb, simulateLatency, computeWardMetrics } from '../mocks/mockDb';
import { ISSUE_CATEGORIES } from '../utils/constants';

export const analyticsApi = {
  async getSummary() {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/analytics/summary');
      return data;
    }
    await simulateLatency(300, 600);
    const db = getMockDb();
    const wards = db.wards.map((w) => computeWardMetrics(w, db.issues));
    const issues = db.issues;

    const totalReports = issues.length;
    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 86400000;
    const fixedIssues = issues.filter((i) => ['Fixed', 'Verified'].includes(i.status));
    const fixedThisMonth = fixedIssues.filter(
      (i) => i.resolvedAt && new Date(i.resolvedAt).getTime() >= thirtyDaysAgo
    ).length;

    const avgFixHours =
      fixedIssues.length > 0
        ? Math.round(
            fixedIssues.reduce((acc, i) => {
              const diff = new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime();
              return acc + Math.max(1, diff / 3600000);
            }, 0) / fixedIssues.length
          )
        : 36;

    const cityScore = Math.round(
      wards.reduce((acc, w) => acc + w.walkabilityScore, 0) / Math.max(1, wards.length)
    );

    const slaCompliancePct = Math.round(
      (issues.filter((i) => !i.slaBreached).length / Math.max(1, totalReports)) * 100
    );

    const byCategory = ISSUE_CATEGORIES.map((cat) => ({
      category: cat,
      count: issues.filter((i) => i.category === cat).length,
    }));

    const issuesOverTime = [
      { month: 'Jul', reported: 48, fixed: 39 },
      { month: 'Aug', reported: 56, fixed: 44 },
      { month: 'Sep', reported: 63, fixed: 51 },
      { month: 'Oct', reported: 71, fixed: 58 },
      { month: 'Nov', reported: 68, fixed: 62 },
      { month: 'Dec', reported: totalReports, fixed: fixedIssues.length },
    ];

    // Resolution time distribution histogram
    const buckets = [
      { range: '< 24h', count: 0 },
      { range: '1-2d', count: 0 },
      { range: '2-3d', count: 0 },
      { range: '3-5d', count: 0 },
      { range: '> 5d', count: 0 },
    ];
    for (const i of fixedIssues) {
      const hrs = (new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime()) / 3600000;
      if (hrs < 24) buckets[0].count += 1;
      else if (hrs < 48) buckets[1].count += 1;
      else if (hrs < 72) buckets[2].count += 1;
      else if (hrs < 120) buckets[3].count += 1;
      else buckets[4].count += 1;
    }

    const wardComparison = [...wards]
      .sort((a, b) => b.walkabilityScore - a.walkabilityScore)
      .slice(0, 10)
      .map((w) => ({
        name: w.name,
        score: w.walkabilityScore,
        open: w.openIssuesCount,
      }));

    return {
      totalReports,
      fixedThisMonth,
      avgFixHours,
      cityScore,
      slaCompliancePct,
      openIssues: issues.filter((i) => !['Fixed', 'Verified', 'Rejected'].includes(i.status)).length,
      slaBreachedCount: issues.filter(
        (i) => i.slaBreached && !['Fixed', 'Verified', 'Rejected'].includes(i.status)
      ).length,
      byCategory,
      issuesOverTime,
      resolutionHistogram: buckets,
      wardComparison,
    };
  },

  async getAuditLogs(params = {}) {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/admin/audit-logs', { params });
      return data;
    }
    await simulateLatency(250, 500);
    const db = getMockDb();
    let logs = db.issues.flatMap((issue) =>
      issue.auditLogs.map((log) => ({
        ...log,
        wardName: issue.wardName,
        category: issue.category,
      }))
    );

    if (params.status && params.status !== 'all') {
      logs = logs.filter((l) => l.status === params.status);
    }
    if (params.search) {
      const q = params.search.trim().toLowerCase();
      logs = logs.filter(
        (l) =>
          l.issueId.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          l.note.toLowerCase().includes(q) ||
          l.wardName.toLowerCase().includes(q)
      );
    }

    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return logs;
  },
};
