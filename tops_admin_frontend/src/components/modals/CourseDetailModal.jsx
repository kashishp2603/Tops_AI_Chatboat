import React from 'react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { BookOpen, Tag, Clock, IndianRupee, Layers, CheckCircle2 } from 'lucide-react';

export default function CourseDetailModal({ isOpen, onClose, course, modules = [], isLoadingModules = false }) {
  if (!isOpen || !course) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Course Overview: ${course.name}`}
      size="lg"
    >
      <div className="space-y-6">
        {/* Header Summary */}
        <div className="p-5 rounded-xl bg-[#0d131f] border border-slate-800">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-bold text-white">{course.name}</h3>
                <StatusBadge status={course.is_active} type="course" />
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">Course ID: #{course.id}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 font-medium">Standard Fee</span>
              <div className="text-xl font-bold text-emerald-400">
                ₹{course.price?.toLocaleString('en-IN') || '0'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-5 pt-4 border-t border-slate-800 text-sm">
            <div className="flex items-center gap-2 text-slate-300">
              <Tag className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="truncate">{course.category || 'N/A'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Clock className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{course.duration || 'N/A'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Layers className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{modules.length} syllabus modules</span>
            </div>
          </div>
        </div>

        {/* Modules List */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-400" />
              Curriculum Modules ({modules.length})
            </h4>
          </div>

          {isLoadingModules ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading modules...</div>
          ) : modules.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-slate-800 bg-[#0d131f] text-slate-400 text-xs">
              No modules registered for this course yet. Add modules via the Course Modules menu.
            </div>
          ) : (
            <div className="space-y-2">
              {modules.map((m, idx) => (
                <div
                  key={m.id || idx}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#0d131f] border border-slate-800 text-xs text-slate-200"
                >
                  <div className="w-6 h-6 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold text-[10px]">
                    {idx + 1}
                  </div>
                  <span className="font-medium text-slate-200">{m.module_name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          >
            Close Overview
          </button>
        </div>
      </div>
    </Modal>
  );
}
