import api from './api';

export const reportService = {
  async getReportsOverview() {
    const response = await api.get('/admin/reports/overview');
    return response.data;
  },
};
