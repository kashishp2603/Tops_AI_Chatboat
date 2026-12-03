import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  Eye, 
  Edit, 
  Trash2, 
  Mail, 
  Phone, 
  Calendar,
  RefreshCw
} from 'lucide-react';
import { studentService } from '../services/studentService';
import Pagination from '../components/common/Pagination';
import ConfirmModal from '../components/common/ConfirmModal';
import StudentModal from '../components/modals/StudentModal';
import StudentDetailModal from '../components/modals/StudentDetailModal';
import { useToast } from '../context/ToastContext';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const { showSuccess, showError } = useToast();

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const res = await studentService.getStudents({
        search: searchQuery,
        page,
        page_size: pageSize,
      });
      setStudents(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      showError(err.friendlyMessage || err.response?.data?.detail || 'Failed to load students');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [page, pageSize, searchQuery]);

  // Handle search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchTerm.trim());
  };

  // Open Details Modal
  const handleViewDetails = async (student) => {
    setIsDetailOpen(true);
    setIsLoadingDetail(true);
    try {
      const res = await studentService.getStudentDetail(student.id);
      setDetailData(res.data || res);
    } catch (err) {
      showError(err.friendlyMessage || err.response?.data?.detail || 'Failed to fetch student details');
      setIsDetailOpen(false);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Open Create Modal
  const handleOpenAdd = () => {
    setSelectedStudent(null);
    setIsAddEditOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (student) => {
    setSelectedStudent(student);
    setIsAddEditOpen(true);
  };

  // Save Student (Create or Update)
  const handleSaveStudent = async (formData) => {
    setIsActionLoading(true);
    try {
      if (selectedStudent) {
        // Update existing student
        const payload = {
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone,
        };
        if (formData.password?.trim()) {
          payload.password = formData.password.trim();
        }
        await studentService.updateStudent(selectedStudent.id, payload);
        showSuccess(`Student ${formData.full_name} updated successfully`);
      } else {
        // Create new student
        await studentService.createStudent(formData);
        showSuccess(`Student ${formData.full_name} registered successfully`);
      }
      setIsAddEditOpen(false);
      fetchStudents();
    } catch (err) {
      showError(err.friendlyMessage || err.response?.data?.detail || 'Failed to save student profile');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!studentToDelete) return;
    setIsActionLoading(true);
    try {
      await studentService.deleteStudent(studentToDelete.id);
      showSuccess(`Student ${studentToDelete.full_name} deleted successfully`);
      setIsDeleteOpen(false);
      setStudentToDelete(null);
      fetchStudents();
    } catch (err) {
      showError(err.friendlyMessage || err.response?.data?.detail || 'Cannot delete student with registration or payment history');
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-blue-400" />
            Student Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Directory of registered students, account details, and enrollment histories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchStudents()}
            disabled={isLoading}
            className="p-2 text-slate-400 hover:text-white bg-[#111726] border border-slate-800 rounded-xl hover:border-slate-700 transition-colors"
            title="Refresh students list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-400' : ''}`} />
          </button>
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Student</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, email or phone..."
            className="w-full pl-9 pr-20 py-2 rounded-xl bg-[#0d131f] border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg transition-colors"
          >
            Search
          </button>
        </form>

        <div className="text-xs text-slate-400 font-medium">
          Total Registered: <span className="font-bold text-white">{total}</span>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0d131f] text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-6">Student Info</th>
                <th className="py-3.5 px-6">Contact Details</th>
                <th className="py-3.5 px-6">Joined Date</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400 text-sm">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                      <span>Loading student directory...</span>
                    </div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400 text-sm">
                    <Users className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                    No students found matching your criteria.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 font-bold text-sm flex items-center justify-center uppercase">
                          {student.full_name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <div className="font-bold text-white leading-tight">{student.full_name}</div>
                          <span className="text-[11px] font-mono text-slate-400">ID: #{student.id}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <Mail className="w-3.5 h-3.5 text-slate-500" />
                          <span>{student.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Phone className="w-3.5 h-3.5 text-slate-500" />
                          <span>{student.phone || 'N/A'}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>
                          {student.created_at
                            ? new Date(student.created_at).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })
                            : 'N/A'}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleViewDetails(student)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800 transition-colors"
                          title="View Registrations & Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(student)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                          title="Edit Student Profile"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setStudentToDelete(student);
                            setIsDeleteOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                          title="Delete Student"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={page}
          pageSize={pageSize}
          totalItems={total}
          onPageChange={(p) => setPage(p)}
          loading={isLoading}
        />
      </div>

      {/* Add / Edit Student Modal */}
      <StudentModal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveStudent}
        student={selectedStudent}
        isLoading={isActionLoading}
      />

      {/* Student Details & History Modal */}
      <StudentDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        data={detailData}
        isLoading={isLoadingDetail}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setStudentToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Student Account"
        message={`Are you sure you want to permanently remove ${studentToDelete?.full_name}? Students with linked registrations or payments cannot be deleted.`}
        confirmText="Confirm Delete"
        isDanger={true}
        isLoading={isActionLoading}
      />
    </div>
  );
}
