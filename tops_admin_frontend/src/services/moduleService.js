import api from './api';

export const moduleService = {
  async getModulesForCourse(courseId) {
    const response = await api.get(`/courses/${courseId}/modules`);
    return response.data;
  },

  async createModule(courseId, payload) {
    // payload: { module_name }
    const response = await api.post(`/courses/${courseId}/modules`, payload);
    return response.data;
  },

  async updateModule(moduleId, payload) {
    // payload: { module_name }
    const response = await api.put(`/modules/${moduleId}`, payload);
    return response.data;
  },

  async partialUpdateModule(moduleId, payload) {
    const response = await api.patch(`/modules/${moduleId}`, payload);
    return response.data;
  },

  async deleteModule(moduleId) {
    const response = await api.delete(`/modules/${moduleId}`);
    return response.data;
  },
};
