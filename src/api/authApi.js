import apiClient, { USE_MOCK, setAccessToken } from './client';
import { getMockDb, simulateLatency, sanitizeUser } from '../mocks/mockDb';

const MOCK_REFRESH_HINT_KEY = 'footpathscore_mock_uid';

export const authApi = {
  async login({ email, password }) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post('/auth/login', { email, password });
      setAccessToken(data.accessToken);
      return data;
    }
    await simulateLatency(350, 600);
    const db = getMockDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) {
      throw new Error('Invalid email or password.');
    }
    if (!user.active) {
      throw new Error('Your account has been deactivated. Please contact BBMP Admin.');
    }
    db.currentUserId = user.id;
    // Only stores user id hint in sessionStorage to mimic httpOnly refresh cookie across page reloads in mock mode
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(MOCK_REFRESH_HINT_KEY, user.id);
    }
    const accessToken = `mock-jwt-${user.id}-${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: sanitizeUser(user) };
  },

  async register({ name, email, password, wardId }) {
    if (!USE_MOCK) {
      const { data } = await apiClient.post('/auth/register', { name, email, password, wardId });
      setAccessToken(data.accessToken);
      return data;
    }
    await simulateLatency(400, 700);
    const db = getMockDb();
    const exists = db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const newUser = {
      id: `u-citizen-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'citizen', // public registration is always citizen
      wardId,
      active: true,
      joinedAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    db.currentUserId = newUser.id;
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(MOCK_REFRESH_HINT_KEY, newUser.id);
    }
    const accessToken = `mock-jwt-${newUser.id}-${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: sanitizeUser(newUser) };
  },

  async refresh() {
    if (!USE_MOCK) {
      const { data } = await apiClient.post('/auth/refresh');
      setAccessToken(data.accessToken);
      return data;
    }
    await simulateLatency(200, 350);
    const db = getMockDb();
    const uid =
      db.currentUserId ||
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(MOCK_REFRESH_HINT_KEY) : null);
    if (!uid) {
      return { accessToken: null, user: null };
    }
    const user = db.users.find((u) => u.id === uid && u.active);
    if (!user) {
      return { accessToken: null, user: null };
    }
    db.currentUserId = user.id;
    const accessToken = `mock-jwt-${user.id}-${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: sanitizeUser(user) };
  },

  async me() {
    if (!USE_MOCK) {
      const { data } = await apiClient.get('/auth/me');
      return data;
    }
    await simulateLatency(180, 320);
    const db = getMockDb();
    const user = db.users.find((u) => u.id === db.currentUserId);
    if (!user) throw new Error('Not authenticated');
    return { user: sanitizeUser(user) };
  },

  async logout() {
    if (!USE_MOCK) {
      await apiClient.post('/auth/logout');
      setAccessToken(null);
      return;
    }
    await simulateLatency(150, 250);
    const db = getMockDb();
    db.currentUserId = null;
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(MOCK_REFRESH_HINT_KEY);
    }
    setAccessToken(null);
  },

  async updateProfile({ name, wardId, currentPassword, newPassword }) {
    if (!USE_MOCK) {
      const { data } = await apiClient.patch('/auth/me', {
        name,
        wardId,
        currentPassword,
        newPassword,
      });
      return data;
    }
    await simulateLatency(350, 600);
    const db = getMockDb();
    const user = db.users.find((u) => u.id === db.currentUserId);
    if (!user) throw new Error('Session expired.');
    if (newPassword) {
      if (currentPassword !== user.password) {
        throw new Error('Current password is incorrect.');
      }
      user.password = newPassword;
    }
    if (name) user.name = name.trim();
    if (wardId) user.wardId = wardId;
    return { user: sanitizeUser(user) };
  },
};
