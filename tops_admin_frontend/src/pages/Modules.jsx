import React, { useEffect, useState } from 'react';
import { Layers, Plus, Edit, Trash2, RefreshCw, BookOpen } from 'lucide-react';
import { courseService } from '../services/courseService';
import { moduleService } from '../services/moduleService';
import ModuleModal from '../components/modals/ModuleModal';
import ConfirmModal from '../components/common/ConfirmModal';
import { useToast } from '../context/ToastContext';

export default function Modules() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [isLoadingModules, setIsLoadingModules] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState(null);
  const [moduleToDelete, setModuleToDelete] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const { showSuccess, showError } = useToast();

  const loadCourses = async () => {
    setIsLoadingCourses(true);
    try {
      const res = await courseService.getCourses({ page: 1, page_size: 100 });
      setCourses(res.data || []);
      if (res.data?.length > 0 && !selectedCourseId) {
        setSelectedCourseId(String(res.data[0].id));
      }
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to load courses');
    } finally {
      setIsLoadingCourses(false);
    }
  };

  const loadModules = async (courseId) => {
    if (!courseId) {
      setModules([]);
      return;
    }
    setIsLoadingModules(true);
    try {
      const res = await moduleService.getModulesForCourse(courseId);
      setModules(res.data || []);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to load modules');
      setModules([]);
    } finally {
      setIsLoadingModules(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    const course = courses.find((c) => String(c.id) === String(selectedCourseId));
    setSelectedCourse(course || null);
    loadModules(selectedCourseId);
  }, [selectedCourseId, courses]);

  const handleSave = async (payload) => {
    if (!selectedCourseId) return;
    setIsActionLoading(true);
    try {
      if (editingModule) {
        await moduleService.updateModule(editingModule.id, payload);
        showSuccess('Module updated successfully');
      } else {
        await moduleService.createModule(selectedCourseId, payload);
        showSuccess('Module added successfully');
      }
      setIsModalOpen(false);
      setEditingModule(null);
      loadModules(selectedCourseId);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to save module');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!moduleToDelete) return;
    setIsActionLoading(true);
    try {
      await moduleService.deleteModule(moduleToDelete.id);
      showSuccess(`Module "${moduleToDelete.module_name}" deleted`);
      setModuleToDelete(null);
      loadModules(selectedCourseId);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to delete module');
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
            <Layers className="w-6 h-6 text-blue-400" />
            Course Curriculum Modules
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Organize modules and syllabus topics per course offering.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              loadCourses();
              if (selectedCourseId) loadModules(selectedCourseId);
            }}
            disabled={isLoadingCourses || isLoadingModules}
            className="p-2 text-slate-400 hover:text-white bg-[#111726] border border-slate-800 rounded-xl hover:border-slate-700 transition-colors"
            title="Refresh modules"
          >
            <RefreshCw className={`w-4 h-4 ${(isLoadingCourses || isLoadingModules) ? 'animate-spin text-blue-400' : ''}`} />
          </button>
          <button
            onClick={() => {
              setEditingModule(null);
              setIsModalOpen(true);
            }}
            disabled={!selectedCourseId}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Module</span>
          </button>
        </div>
      </div>

      {/* Course Selector Bar */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Select Course to Edit Curriculum
          </label>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            disabled={isLoadingCourses}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#0d131f] text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            {courses.length === 0 ? (
              <option value="">No courses available</option>
            ) : (
              courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.category || 'General'})
                </option>
              ))
            )}
          </select>
        </div>

        {selectedCourse && (
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <div>
              <span className="block text-slate-500">Duration</span>
              <span className="font-semibold text-white">{selectedCourse.duration || 'N/A'}</span>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div>
              <span className="block text-slate-500">Curriculum Total</span>
              <span className="font-semibold text-white">{modules.length} Modules</span>
            </div>
          </div>
        )}
      </div>

      {/* Modules List Container */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-800 bg-[#0d131f] flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-400" />
            {selectedCourse ? `Syllabus for: ${selectedCourse.name}` : 'Modules'}
          </h3>
          <span className="text-xs text-slate-400 font-mono">{modules.length} topics</span>
        </div>

        {isLoadingModules ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="w-6 h-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
              <span>Loading module records...</span>
            </div>
          </div>
        ) : !selectedCourseId ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            Select a course above to view and manage its curriculum modules.
          </div>
        ) : modules.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            <Layers className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            No modules have been created for this course yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {modules.map((m, idx) => (
              <div
                key={m.id || idx}
                className="flex items-center justify-between p-4 px-6 hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white leading-tight">{m.module_name}</h4>
                    <span className="text-[11px] font-mono text-slate-500">Module ID: #{m.id}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingModule(m);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                    title="Edit Module"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setModuleToDelete(m)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                    title="Delete Module"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Module Modal */}
      <ModuleModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingModule(null);
        }}
        onSave={handleSave}
        module={editingModule}
        courseName={selectedCourse?.name || ''}
        isLoading={isActionLoading}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!moduleToDelete}
        onClose={() => setModuleToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Module"
        message={`Delete module "${moduleToDelete?.module_name}"? This action removes it from the curriculum.`}
        confirmText="Confirm Delete"
        isDanger={true}
        isLoading={isActionLoading}
      />
    </div>
  );
}
