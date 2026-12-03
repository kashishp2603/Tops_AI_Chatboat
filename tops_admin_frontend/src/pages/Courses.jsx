import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Search,
  Plus,
  Eye,
  Edit,
  Archive,
  CheckCircle2,
  RefreshCw,
  Layers,
} from 'lucide-react';
import { courseService } from '../services/courseService';
import { moduleService } from '../services/moduleService';
import Pagination from '../components/common/Pagination';
import ConfirmModal from '../components/common/ConfirmModal';
import CourseModal from '../components/modals/CourseModal';
import CourseDetailModal from '../components/modals/CourseDetailModal';
import StatusBadge from '../components/common/StatusBadge';
import { useToast } from '../context/ToastContext';

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailCourse, setDetailCourse] = useState(null);
  const [detailModules, setDetailModules] = useState([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const { showSuccess, showError } = useToast();

  const fetchCourses = async () => {
    setIsLoading(true);
    try {
      const params = { search: searchQuery, page, page_size: pageSize };
      if (statusFilter === 'active') params.active = true;
      if (statusFilter === 'archived') params.active = false;
      const res = await courseService.getCourses(params);
      setCourses(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [page, pageSize, searchQuery, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchTerm.trim());
  };

  const handleViewDetails = async (course) => {
    setIsDetailOpen(true);
    setIsLoadingDetail(true);
    setDetailCourse(course);
    try {
      const res = await courseService.getCourseDetail(course.id);
      const payload = res.data || res;
      setDetailCourse({
        ...course,
        ...payload,
        price: payload.price ?? payload.fees ?? course.price,
      });
      const modules = payload.modules || [];
      if (modules.length) {
        setDetailModules(modules);
      } else {
        const moduleRes = await moduleService.getModulesForCourse(course.id);
        setDetailModules(moduleRes.data || []);
      }
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to fetch course details');
      setIsDetailOpen(false);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleSaveCourse = async (formData) => {
    setIsActionLoading(true);
    const payload = {
      name: formData.name,
      category: formData.category,
      duration: formData.duration,
      price: Number(formData.price),
      is_active: formData.is_active,
    };
    try {
      if (selectedCourse) {
        await courseService.updateCourse(selectedCourse.id, payload);
        showSuccess(`Course "${formData.name}" updated successfully`);
      } else {
        await courseService.createCourse(payload);
        showSuccess(`Course "${formData.name}" created successfully`);
      }
      setIsAddEditOpen(false);
      fetchCourses();
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to save course');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleToggleActive = (course) => {
    const isCurrentlyActive = course.is_active ?? true;
    setConfirmAction({
      type: isCurrentlyActive ? 'archive' : 'activate',
      course,
      title: isCurrentlyActive ? 'Archive Course' : 'Activate Course',
      message: isCurrentlyActive
        ? `Archive "${course.name}"? It will no longer appear as active for new enrollments.`
        : `Activate "${course.name}"? It will be visible for enrollment.`,
      confirmText: isCurrentlyActive ? 'Archive' : 'Activate',
      isDanger: isCurrentlyActive,
    });
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setIsActionLoading(true);
    const { type, course } = confirmAction;
    try {
      if (type === 'archive') {
        await courseService.archiveCourse(course.id);
        showSuccess(`Course "${course.name}" archived`);
      } else if (type === 'activate') {
        await courseService.activateCourse(course.id);
        showSuccess(`Course "${course.name}" activated`);
      }
      setConfirmAction(null);
      fetchCourses();
    } catch (err) {
      showError(err.friendlyMessage || 'Action failed');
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
            <BookOpen className="w-6 h-6 text-blue-400" />
            Course Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create curricula, manage course pricing and duration, and toggle course lifecycle.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchCourses()}
            disabled={isLoading}
            className="p-2 text-slate-400 hover:text-white bg-[#111726] border border-slate-800 rounded-xl hover:border-slate-700 transition-colors"
            title="Refresh courses"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-400' : ''}`} />
          </button>
          <button
            onClick={() => {
              setSelectedCourse(null);
              setIsAddEditOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Course</span>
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
            placeholder="Search by title or category..."
            className="w-full pl-9 pr-20 py-2 rounded-xl bg-[#0d131f] border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg transition-colors"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="px-3 py-2 rounded-xl bg-[#0d131f] border border-slate-800 text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="archived">Archived Only</option>
          </select>

          <div className="text-xs text-slate-400 font-medium">
            Total: <span className="font-bold text-white">{total}</span>
          </div>
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0d131f] text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-6">Course Name</th>
                <th className="py-3.5 px-6">Category</th>
                <th className="py-3.5 px-6">Duration</th>
                <th className="py-3.5 px-6">Standard Fee</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                      <span>Loading course directory...</span>
                    </div>
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                    <BookOpen className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                    No courses found matching your filters.
                  </td>
                </tr>
              ) : (
                courses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-6 font-semibold text-white">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 font-bold text-xs flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-white leading-tight">{course.name}</div>
                          <span className="text-[11px] font-mono text-slate-400">ID: #{course.id}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-300">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-medium">
                        {course.category || 'General'}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-400">
                      {course.duration || 'N/A'}
                    </td>

                    <td className="py-4 px-6 font-bold text-white">
                      ₹{course.price ? course.price.toLocaleString('en-IN') : '0'}
                    </td>

                    <td className="py-4 px-6">
                      <StatusBadge status={course.is_active} type="course" />
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleViewDetails(course)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800 transition-colors"
                          title="View Syllabus & Overview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedCourse(course);
                            setIsAddEditOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                          title="Edit Course"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(course)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            course.is_active
                              ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800'
                              : 'text-slate-400 hover:text-emerald-400 hover:bg-slate-800'
                          }`}
                          title={course.is_active ? 'Archive Course' : 'Activate Course'}
                        >
                          {course.is_active ? <Archive className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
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

      {/* Add / Edit Course Modal */}
      <CourseModal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveCourse}
        course={selectedCourse}
        isLoading={isActionLoading}
      />

      {/* Course Detail Modal */}
      <CourseDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        course={detailCourse}
        modules={detailModules}
        isLoadingModules={isLoadingDetail}
      />

      {/* Action Confirmation Modal */}
      <ConfirmModal
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeConfirmAction}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmText={confirmAction?.confirmText}
        isDanger={confirmAction?.isDanger}
        isLoading={isActionLoading}
      />
    </div>
  );
}
