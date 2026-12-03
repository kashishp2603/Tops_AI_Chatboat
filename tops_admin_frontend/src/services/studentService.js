import api from './api';

export const studentService = {
  async getStudents({ search = '', page = 1, page_size = 20 } = {}) {
    const params = { page, page_size };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    const response = await api.get('/admin/students', { params });
    return response.data;
  },

  async getStudentDetail(studentId) {
    const response = await api.get(`/admin/students/${studentId}`);
    return response.data;
  },

  async getAdminStudents(params) {
    return studentService.getStudents(params);
  },

  async getAdminStudentDetail(studentId) {
    return studentService.getStudentDetail(studentId);
  },

  async createStudent(payload) {
    // payload: { full_name, email, phone, password }
    const response = await api.post('/students', payload);
    return response.data;
  },

  async updateStudent(studentId, payload) {
    // payload: { full_name, email, phone, password }
    const response = await api.put(`/students/${studentId}`, payload);
    return response.data;
  },

  async partialUpdateStudent(studentId, payload) {
    // payload: { full_name?, email?, phone?, password? }
    const response = await api.patch(`/students/${studentId}`, payload);
    return response.data;
  },

  async deleteStudent(studentId) {
    const response = await api.delete(`/students/${studentId}`);
    return response.data;
  },
};
