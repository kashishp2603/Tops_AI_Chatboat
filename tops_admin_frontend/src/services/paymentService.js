import api from './api';

export const paymentService = {
  async getPayments({ status = '' } = {}) {
    const params = {};
    if (status && status.trim()) {
      params.status = status.trim().toLowerCase();
    }
    const response = await api.get('/admin/payments', { params });
    return response.data;
  },

  async searchPayments({ search = '', status = '', page = 1, page_size = 20 } = {}) {
    const params = { page, page_size };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (status && status.trim()) {
      params.status = status.trim().toLowerCase();
    }
    const response = await api.get('/admin/payments/search', { params });
    return response.data;
  },

  async getPaymentDetail(paymentId) {
    const response = await api.get(`/admin/payments/${paymentId}`);
    return response.data;
  },
};
