import apiClient, { USE_MOCK } from './client';
import { getMockDb, simulateLatency, computeWardMetrics } from '../mocks/mockDb';
import { computeWalkabilityScore } from '../utils/score';

export const wardsApi = {
  async list() {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/wards');
      return data;
    }
    await simulateLatency(250, 500);
    const db = getMockDb();
    return db.wards.map((w) => computeWardMetrics(w, db.issues));
  },

  async getLeaderboard(params = {}) {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/leaderboard', { params });
      return data;
    }
    await simulateLatency(300, 550);
    const db = getMockDb();
    const enriched = db.wards
      .map((w) => computeWardMetrics(w, db.issues))
      .sort((a, b) => b.walkabilityScore - a.walkabilityScore)
      .map((w, idx) => ({ ...w, rank: idx + 1 }));
    return enriched;
  },

  async getById(wardId) {
    if (!USE_MOCK) {
      const { data } = await apiClient.get(`/wards/${wardId}`);
      return data;
    }
    await simulateLatency(250, 500);
    const db = getMockDb();
    const ward = db.wards.find((w) => w.id === wardId);
    if (!ward) throw new Error('Ward not found.');
    const metrics = computeWardMetrics(ward, db.issues);
    const wardIssues = db.issues
      .filter((i) => i.wardId === wardId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return {
      ward: metrics,
      issues: wardIssues,
    };
  },

  async create(payload) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post('/wards', payload);
      return data;
    }
    await simulateLatency(350, 600);
    const db = getMockDb();
    const breakdown = {
      resolutionSpeedScore: 65,
      densityScore: 70,
      slaComplianceScore: 70,
      citizenFeedbackScore: 65,
    };
    const newWard = {
      id: `w-${String(payload.wardNumber).padStart(3, '0')}`,
      wardNumber: Number(payload.wardNumber),
      name: payload.name.trim(),
      centerLat: Number(payload.centerLat),
      centerLng: Number(payload.centerLng),
      roadLengthKm: Number(payload.roadLengthKm || 35),
      assignedOfficialId: payload.assignedOfficialId || null,
      trendDelta: 0,
      breakdown,
      walkabilityScore: computeWalkabilityScore(breakdown),
      history: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((month) => ({
        month,
        score: computeWalkabilityScore(breakdown),
      })),
    };
    if (db.wards.some((w) => w.id === newWard.id || w.wardNumber === newWard.wardNumber)) {
      throw new Error(`Ward #${newWard.wardNumber} already exists.`);
    }
    db.wards.push(newWard);
    return computeWardMetrics(newWard, db.issues);
  },

  async update(wardId, payload) {
    if (!USE_MOCK) {
      const { data } = await apiClient.patch(`/wards/${wardId}`, payload);
      return data;
    }
    await simulateLatency(300, 550);
    const db = getMockDb();
    const ward = db.wards.find((w) => w.id === wardId);
    if (!ward) throw new Error('Ward not found.');
    if (payload.name !== undefined) ward.name = payload.name.trim();
    if (payload.wardNumber !== undefined) ward.wardNumber = Number(payload.wardNumber);
    if (payload.centerLat !== undefined) ward.centerLat = Number(payload.centerLat);
    if (payload.centerLng !== undefined) ward.centerLng = Number(payload.centerLng);
    if (payload.assignedOfficialId !== undefined) ward.assignedOfficialId = payload.assignedOfficialId;
    return computeWardMetrics(ward, db.issues);
  },
};
