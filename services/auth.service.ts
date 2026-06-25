import api from '@/lib/api';
import type { User } from '@/types';

export const authService = {
  async login(email: string, password: string): Promise<User> {
    const res = await api.post('/auth/login', { email, password });
    return res.data.data.user;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async getMe(): Promise<User> {
    const res = await api.get('/auth/me');
    return res.data.data.user;
  },

  async refresh(): Promise<void> {
    await api.post('/auth/refresh');
  },
};
