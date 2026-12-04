
import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

class ApiClient {
  private client: AxiosInstance;
  private refreshPromise: Promise<string> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      const accessToken = localStorage.getItem('accessToken');
      if (accessToken && config.headers) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const newToken = await this.refreshToken();
            if (newToken && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            return this.client(originalRequest);
          } catch {
            this.clearAuth();
            window.location.href = '/login';
            return Promise.reject(error);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private async refreshToken(): Promise<string> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const response = await axios.post(
          `${API_URL}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const { accessToken } = response.data;
        localStorage.setItem('accessToken', accessToken);
        return accessToken;
      } catch (error) {
        throw error;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private clearAuth() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
  }

  setToken(token: string) {
    localStorage.setItem('accessToken', token);
  }

  clearToken() {
    this.clearAuth();
  }

  // Auth
  async register(data: { username: string; email: string; password: string; displayName?: string }) {
    const response = await this.client.post('/api/auth/register', data);
    return response.data;
  }

  async login(username: string, password: string) {
    const response = await this.client.post('/api/auth/login', { username, password });
    return response.data;
  }

  async logout() {
    const response = await this.client.post('/api/auth/logout');
    return response.data;
  }

  async getMe() {
    const response = await this.client.get('/api/auth/me');
    return response.data;
  }

  // User/Profile
  async getProfile() {
    const response = await this.client.get('/api/users/me/profile');
    return response.data;
  }

  async updateProfile(data: { bio?: string; interests?: string[]; avatarUrl?: string }) {
    const response = await this.client.patch('/api/users/me/profile', data);
    return response.data;
  }

  async getMatchedUsers() {
    const response = await this.client.get('/api/users/matched');
    return response.data;
  }

  async getPublicProfile(username: string) {
    const response = await this.client.get(`/api/users/${username}`);
    return response.data;
  }

  // Matching
  async requestMatch() {
    const response = await this.client.post('/api/matching/request');
    return response.data;
  }

  async getMatchStatus() {
    const response = await this.client.get('/api/matching/status');
    return response.data;
  }

  async getMatch(matchId: string) {
    const response = await this.client.get(`/api/matching/${matchId}`);
    return response.data;
  }

  // Accept or decline a match request.
  // This is separate from accepting a chat request.
  async respondToMatch(matchId: string, accept: boolean) {
    const response = await this.client.post(
      `/api/matching/${matchId}/respond`,
      { accept }
    );
    return response.data;
  }

  async endMatch(matchId: string, reason?: string) {
    const response = await this.client.post(`/api/matching/${matchId}/end`, { reason });
    return response.data;
  }

  async getMatchingPreferences() {
    const response = await this.client.get('/api/matching/preferences');
    return response.data;
  }

  async saveMatchingPreferences(data: {
    age: number;
    gender: 'MALE' | 'FEMALE';
    preferredGender: 'MEN' | 'WOMEN' | 'EVERYONE';
    minAge: number;
    maxAge: number;
  }) {
    const response = await this.client.put('/api/matching/preferences', data);
    return response.data;
  }

  async getMatchmakingRequest() {
    const response = await this.client.get('/api/matching/request');
    return response.data;
  }

  async cancelMatchmakingRequest() {
    const response = await this.client.delete('/api/matching/request');
    return response.data;
  }

  // Notifications
  async getNotifications() {
    const response = await this.client.get('/api/notifications');
    return response.data;
  }

  async getUnreadNotificationCount() {
    const response = await this.client.get('/api/notifications/unread/count');
    return response.data;
  }

  async markNotificationRead(notificationId: string) {
    const response = await this.client.patch(
      `/api/notifications/${notificationId}/read`
    );
    return response.data;
  }

  async markAllNotificationsRead() {
    const response = await this.client.patch('/api/notifications/read-all');
    return response.data;
  }

  // Chat Requests
  async sendChatRequest(matchId: string) {
    const response = await this.client.post('/api/chat/request', { matchId });
    return response.data;
  }

  async respondToChatRequest(requestId: string, accept: boolean) {
    const response = await this.client.patch(`/api/chat/request/${requestId}`, { accept });
    return response.data;
  }

  async getPendingRequests() {
    const response = await this.client.get('/api/chat/requests');
    return response.data;
  }

  async getSentRequests() {
    const response = await this.client.get('/api/chat/requests/sent');
    return response.data;
  }

  // Messages
  async getMessages(matchId: string, limit?: number, before?: Date) {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (before) params.append('before', before.toISOString());
    const response = await this.client.get(`/api/messages/${matchId}?${params}`);
    return response.data;
  }

  async sendMessage(matchId: string, content: string) {
    const response = await this.client.post(`/api/messages/${matchId}`, { content });
    return response.data;
  }

  async markAsRead(matchId: string) {
    const response = await this.client.post(`/api/messages/${matchId}/read`);
    return response.data;
  }

  async getUnreadCount() {
    const response = await this.client.get('/api/messages/unread/count');
    return response.data;
  }

  // Safety
  async blockUser(userId: string, reason?: string) {
    const response = await this.client.post(`/api/safety/block/${userId}`, { reason });
    return response.data;
  }

  async unblockUser(userId: string) {
    const response = await this.client.delete(`/api/safety/block/${userId}`);
    return response.data;
  }

  async getBlockedUsers() {
    const response = await this.client.get('/api/safety/blocks');
    return response.data;
  }

  async checkBlocked(userId: string) {
    const response = await this.client.get(`/api/safety/block/check/${userId}`);
    return response.data;
  }

  async reportUser(reportedUserId: string, reason: string, details?: string) {
    const response = await this.client.post('/api/safety/report', { reportedUserId, reason, details });
    return response.data;
  }

  // Identity Reveal
  async requestReveal(matchId: string) {
    const response = await this.client.post('/api/safety/reveal/request', { matchId });
    return response.data;
  }

  async respondToReveal(matchId: string, consent: boolean) {
    const response = await this.client.patch('/api/safety/reveal/respond', { matchId, consent });
    return response.data;
  }

  async getRevealStatus(matchId: string) {
    const response = await this.client.get(`/api/safety/reveal/status/${matchId}`);
    return response.data;
  }

  async getRevealedIdentity(matchId: string) {
    const response = await this.client.get(`/api/safety/reveal/identity/${matchId}`);
    return response.data;
  }

  async endConversation(matchId: string) {
    const response = await this.client.post(`/api/safety/end-chat/${matchId}`);
    return response.data;
  }

  // Admin
  async getAdminStats() {
    const response = await this.client.get('/api/admin/stats');
    return response.data.stats ?? response.data;
  }

  async getAdminUsers(params: { page: number; limit: number; search?: string; status?: string }) {
    const response = await this.client.get('/api/admin/users', { params });
    return response.data;
  }

  async getAdminUserDetails(userId: string) {
    const response = await this.client.get(`/api/admin/users/${userId}`);
    return response.data;
  }

  async suspendUser(userId: string, reason: string) {
    const response = await this.client.patch(`/api/admin/users/${userId}/suspend`, { reason });
    return response.data;
  }

  async unsuspendUser(userId: string) {
    const response = await this.client.patch(`/api/admin/users/${userId}/unsuspend`);
    return response.data;
  }

  async getAdminMatches(params: { page: number; limit: number; status?: string }) {
    const response = await this.client.get('/api/admin/matches', { params });
    return response.data;
  }

  async endMatchAdmin(matchId: string, reason: string) {
    const response = await this.client.post(`/api/admin/matches/${matchId}/end`, { reason });
    return response.data;
  }

  async getAdminReports(params: { page: number; limit: number; status?: string }) {
    const response = await this.client.get('/api/admin/reports', { params });
    return response.data;
  }

  async updateReportStatus(reportId: string, status: string, resolution?: string) {
    const response = await this.client.patch(`/api/admin/reports/${reportId}`, { status, resolution });
    return response.data;
  }

  async getAdminSettings() {
    const response = await this.client.get('/api/admin/settings');
    return response.data.settings ?? response.data;
  }

  async updateAdminSettings(data: {
    registrationOpen?: boolean;
    matchingEnabled?: boolean;
    maxMatchesPerUser?: number;
    chatRequestExpiry?: number;
  }) {
    const response = await this.client.patch('/api/admin/settings', data);
    return response.data.settings ?? response.data;
  }

  async runMatching() {
    const response = await this.client.post('/api/matching/admin/run', {});
    return response.data;
  }

  getWsUrl(): string {
    return WS_URL;
  }
}

export const api = new ApiClient();
export default api;
