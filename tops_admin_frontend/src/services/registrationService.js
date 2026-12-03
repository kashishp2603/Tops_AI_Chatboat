import api from './api';

export const registrationService = {
  async getRegistrations({ search = '', status = '', page = 1, page_size = 20 } = {}) {
    const params = { page, page_size };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (status && status.trim()) {
      params.status = status.trim();
    }
    const response = await api.get('/admin/registrations', { params });
    return response.data;
  },

  async getRegistrationDetail(registrationId) {
    const response = await api.get(`/admin/registrations/${registrationId}`);
    return response.data;
  },
};
