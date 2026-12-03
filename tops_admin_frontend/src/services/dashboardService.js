import api from './api';

export const dashboardService = {
  async getDashboard() {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },
};
