import api from './api';

export const authService = {
  async login(email, password) {
    const response = await api.post('/admin/login', {
      email: email.trim().toLowerCase(),
      password: password,
    });
    const { access_token, admin } = response.data;
    if (access_token) {
      localStorage.setItem('admin_token', access_token);
      localStorage.setItem('admin_profile', JSON.stringify(admin));
    }
    return response.data;
  },

  async getMe() {
    const response = await api.get('/admin/me');
    if (response.data) {
      localStorage.setItem('admin_profile', JSON.stringify(response.data));
    }
    return response.data;
  },

  logout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_profile');
  },

  getToken() {
    return localStorage.getItem('admin_token');
  },

  getCurrentAdmin() {
    const data = localStorage.getItem('admin_profile');
    try {
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  isAuthenticated() {
    return !!localStorage.getItem('admin_token');
  },
};
