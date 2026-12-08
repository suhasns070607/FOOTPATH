import apiClient, { USE_MOCK } from './client';
import {
  getMockDb,
  simulateLatency,
  maybeSimulateTransientError,
  createMockIssue,
  findNearbyIssues,
} from '../mocks/mockDb';
import { haversineDistanceMeters } from '../utils/geo';
import { getSlaInfo } from '../utils/date';

export const issuesApi = {
  async list(params = {}) {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/issues', { params });
      return data;
    }
    await simulateLatency(300, 600);
    maybeSimulateTransientError();
    const db = getMockDb();
    let list = [...db.issues];

    const {
      status,
      category,
      ward,
      severity,
      slaState,
      dateFrom,
      dateTo,
      search,
      reportedBy,
      assignedTo,
      near,
      radius = 2000,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = params;

    if (status && status !== 'all') {
      const statuses = String(status).split(',');
      list = list.filter((i) => statuses.includes(i.status));
    }
    if (category && category !== 'all') {
      list = list.filter((i) => i.category === category);
    }
    if (ward && ward !== 'all') {
      list = list.filter((i) => i.wardId === ward);
    }
    if (severity && severity !== 'all') {
      list = list.filter((i) => i.severity === severity);
    }
    if (reportedBy) {
      list = list.filter((i) => i.reportedBy === reportedBy);
    }
    if (assignedTo) {
      list = list.filter((i) => i.assignedTo === assignedTo);
    }
    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      list = list.filter((i) => new Date(i.createdAt).getTime() >= fromTs);
    }
    if (dateTo) {
      const toTs = new Date(dateTo).getTime() + 86400000;
      list = list.filter((i) => new Date(i.createdAt).getTime() <= toTs);
    }
    if (slaState && slaState !== 'all') {
      list = list.filter((i) => {
        const sla = getSlaInfo(i);
        if (slaState === 'breached') return sla.status === 'breached';
        if (slaState === 'due_soon') return sla.status === 'due_soon';
        if (slaState === 'within_sla') return sla.status === 'ok' || sla.status === 'due_soon';
        return true;
      });
    }
    if (search) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.id.toLowerCase().includes(q) ||
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.address.toLowerCase().includes(q) ||
          i.wardName.toLowerCase().includes(q)
      );
    }
    if (near) {
      const [latStr, lngStr] = String(near).split(',');
      const lat = Number(latStr);
      const lng = Number(lngStr);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        list = list
          .map((i) => ({
            ...i,
            distanceMeters: haversineDistanceMeters(lat, lng, i.lat, i.lng),
          }))
          .filter((i) => i.distanceMeters <= Number(radius));
      }
    }

    if (sort === 'upvotes') {
      list.sort((a, b) => b.upvotes - a.upvotes);
    } else if (sort === 'sla_urgency') {
      list.sort((a, b) => new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime());
    } else if (sort === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const total = list.length;
    const safeLimit = Number(limit) || 12;
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const start = (safePage - 1) * safeLimit;
    const items = list.slice(start, start + safeLimit);

    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
    };
  },

  async getNearby(lat, lng, radius = 50) {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/issues', {
        params: { near: `${lat},${lng}`, radius, limit: 10 },
      });
      return data.items || [];
    }
    await simulateLatency(200, 400);
    return findNearbyIssues(lat, lng, radius);
  },

  async getById(issueId) {
    if (!USE_MOCK) {
      const { data } = await apiClient.get(`/issues/${issueId}`);
      return data;
    }
    await simulateLatency(250, 500);
    maybeSimulateTransientError();
    const db = getMockDb();
    const issue = db.issues.find((i) => i.id === issueId);
    if (!issue) throw new Error(`Issue ${issueId} not found.`);
    return structuredClone(issue);
  },

  async create(formDataOrPayload) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post('/issues', formDataOrPayload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }
    await simulateLatency(450, 750);
    const db = getMockDb();
    const currentUser = db.users.find((u) => u.id === db.currentUserId);
    if (!currentUser) throw new Error('You must be signed in to report an issue.');
    return createMockIssue(formDataOrPayload, currentUser);
  },

  async updateStatus(issueId, payload) {
    if (!USE_MOCK) {
      const { data } = await apiClient.patch(`/issues/${issueId}/status`, payload, {
        headers: payload instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      });
      return data;
    }
    await simulateLatency(350, 700);
    const db = getMockDb();
    const issue = db.issues.find((i) => i.id === issueId);
    if (!issue) throw new Error('Issue not found.');
    const actor = db.users.find((u) => u.id === db.currentUserId) || {
      id: 'system',
      name: 'Official',
      role: 'official',
    };

    const now = new Date().toISOString();
    if (payload.assignedTo) {
      const targetOfficial = db.users.find((u) => u.id === payload.assignedTo);
      if (targetOfficial) {
        issue.assignedTo = targetOfficial.id;
        issue.assignedOfficialName = targetOfficial.name;
      }
    }
    if (payload.status) {
      if (payload.status === 'Fixed' && !payload.afterPhotoPreviewUrl && !issue.afterPhotoUrl) {
        throw new Error('An "after" photo is required before marking an issue as Fixed.');
      }
      issue.status = payload.status;
      if (payload.status === 'Fixed' || payload.status === 'Verified') {
        issue.resolvedAt = now;
        issue.slaBreached = new Date(now).getTime() > new Date(issue.slaDeadline).getTime();
      }
    }
    if (payload.afterPhotoPreviewUrl) {
      issue.afterPhotoUrl = payload.afterPhotoPreviewUrl;
    }
    if (payload.workNotes !== undefined) {
      issue.workNotes = payload.workNotes;
    }
    if (payload.rejectionReason !== undefined) {
      issue.rejectionReason = payload.rejectionReason;
    }
    issue.updatedAt = now;

    issue.auditLogs.push({
      id: `aud-${Date.now()}`,
      issueId: issue.id,
      status: issue.status,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      note:
        payload.auditNote ||
        payload.rejectionReason ||
        payload.workNotes ||
        `Status updated to ${issue.status}`,
      timestamp: now,
    });

    return structuredClone(issue);
  },

  async upvote(issueId) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post(`/issues/${issueId}/upvote`);
      return data;
    }
    await simulateLatency(200, 350);
    const db = getMockDb();
    const issue = db.issues.find((i) => i.id === issueId);
    if (!issue) throw new Error('Issue not found.');
    const uid = db.currentUserId || 'anonymous-guest';
    const already = issue.upvotedBy.includes(uid);
    if (already) {
      issue.upvotedBy = issue.upvotedBy.filter((id) => id !== uid);
      issue.upvotes = Math.max(0, issue.upvotes - 1);
    } else {
      issue.upvotedBy.push(uid);
      issue.upvotes += 1;
    }
    return { upvotes: issue.upvotes, hasUpvoted: !already };
  },

  async confirmFix(issueId, { action, comment = '' }) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post(`/issues/${issueId}/confirm`, { action, comment });
      return data;
    }
    await simulateLatency(350, 600);
    const db = getMockDb();
    const issue = db.issues.find((i) => i.id === issueId);
    if (!issue) throw new Error('Issue not found.');
    const actor = db.users.find((u) => u.id === db.currentUserId) || {
      id: issue.reportedBy,
      name: issue.reporterName,
      role: 'citizen',
    };
    const now = new Date().toISOString();

    if (action === 'confirm') {
      issue.status = 'Verified';
      issue.citizenConfirmed = true;
      issue.citizenConfirmComment = comment;
      issue.auditLogs.push({
        id: `aud-${Date.now()}`,
        issueId: issue.id,
        status: 'Verified',
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        note: comment ? `Citizen confirmed fix: "${comment}"` : 'Citizen verified the repair on site.',
        timestamp: now,
      });
    } else {
      issue.status = 'In Progress';
      issue.citizenConfirmed = false;
      issue.resolvedAt = null;
      issue.auditLogs.push({
        id: `aud-${Date.now()}`,
        issueId: issue.id,
        status: 'In Progress',
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        note: comment ? `Citizen reopened issue: "${comment}"` : 'Citizen reopened issue for incomplete repair.',
        timestamp: now,
      });
    }
    issue.updatedAt = now;
    if (comment) {
      issue.comments.push({
        id: `c-${Date.now()}`,
        authorId: actor.id,
        authorName: actor.name,
        authorRole: actor.role,
        text: comment,
        createdAt: now,
      });
    }
    return structuredClone(issue);
  },

  async addComment(issueId, text) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post(`/issues/${issueId}/comments`, { text });
      return data;
    }
    await simulateLatency(250, 450);
    const db = getMockDb();
    const issue = db.issues.find((i) => i.id === issueId);
    if (!issue) throw new Error('Issue not found.');
    const actor = db.users.find((u) => u.id === db.currentUserId);
    if (!actor) throw new Error('Please sign in to post a comment.');

    const comment = {
      id: `c-${Date.now()}`,
      authorId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    issue.comments.push(comment);
    return comment;
  },
};
