import apiClient, { USE_MOCK } from './client';
import { getMockDb, simulateLatency, sanitizeUser } from '../mocks/mockDb';

export const usersApi = {
  async list(params = {}) {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/admin/users', { params });
      return data;
    }
    await simulateLatency(250, 500);
    const db = getMockDb();
    let users = db.users.map(sanitizeUser);
    if (params.role && params.role !== 'all') {
      users = users.filter((u) => u.role === params.role);
    }
    if (params.search) {
      const q = params.search.trim().toLowerCase();
      users = users.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }
    return users;
  },

  async listOfficials() {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/admin/users', { params: { role: 'official' } });
      return data;
    }
    await simulateLatency(180, 320);
    const db = getMockDb();
    return db.users.filter((u) => u.role === 'official' && u.active).map(sanitizeUser);
  },

  async createOfficial({ name, email, password, wardId }) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post('/admin/users', {
        name,
        email,
        password,
        wardId,
        role: 'official',
      });
      return data;
    }
    await simulateLatency(350, 600);
    const db = getMockDb();
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('User with this email already exists.');
    }
    const official = {
      id: `u-official-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: password || 'Official@123',
      role: 'official',
      wardId,
      active: true,
      joinedAt: new Date().toISOString(),
    };
    db.users.push(official);
    return sanitizeUser(official);
  },

  async updateUser(userId, patch) {
    if (!USE_MOCK) {
      const { data } = await apiClient.patch(`/admin/users/${userId}`, patch);
      return data;
    }
    await simulateLatency(250, 500);
    const db = getMockDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    if (patch.role !== undefined) user.role = patch.role;
    if (patch.active !== undefined) user.active = Boolean(patch.active);
    if (patch.wardId !== undefined) user.wardId = patch.wardId;
    return sanitizeUser(user);
  },
};
