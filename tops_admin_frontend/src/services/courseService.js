import api from './api';

export const courseService = {
  async getCourses({ search = '', active = undefined, page = 1, page_size = 20 } = {}) {
    const params = { page, page_size };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    if (active !== undefined && active !== '') {
      params.active = active;
    }
    const response = await api.get('/admin/courses', { params });
    return response.data;
  },

  async getCourseDetail(courseId) {
    const response = await api.get(`/courses/${courseId}`);
    return response.data;
  },

  async createCourse(payload) {
    // payload: { name, category, duration, price }
    const response = await api.post('/courses', payload);
    return response.data;
  },

  async updateCourse(courseId, payload) {
    // payload: { name, category, duration, price }
    const response = await api.put(`/courses/${courseId}`, payload);
    return response.data;
  },

  async partialUpdateCourse(courseId, payload) {
    const response = await api.patch(`/courses/${courseId}`, payload);
    return response.data;
  },

  async archiveCourse(courseId) {
    const response = await api.patch(`/admin/courses/${courseId}/archive`);
    return response.data;
  },

  async activateCourse(courseId) {
    const response = await api.patch(`/admin/courses/${courseId}/activate`);
    return response.data;
  },

  async deleteCourse(courseId) {
    const response = await api.delete(`/courses/${courseId}`);
    return response.data;
  },
};
