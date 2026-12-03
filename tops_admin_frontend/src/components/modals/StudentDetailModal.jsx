import React from 'react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { User, Mail, Phone, Calendar, BookOpen, CreditCard, ExternalLink } from 'lucide-react';

export default function StudentDetailModal({ isOpen, onClose, data, isLoading }) {
  if (!isOpen) return null;

  const student = data?.student || (data?.id ? data : null);
  const registrations = data?.registrations || [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={student ? `Student Details: ${student.full_name}` : 'Student Details'}
      size="xl"
    >
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Loading student profile & records...</span>
        </div>
      ) : !student ? (
        <div className="text-center py-8 text-slate-400 text-sm">No student details found.</div>
      ) : (
        <div className="space-y-6">
          {/* Profile Card */}
          <div className="p-5 rounded-xl bg-[#0d131f] border border-slate-800">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-bold text-lg flex items-center justify-center shadow-sm">
                  {student.full_name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{student.full_name}</h3>
                  <p className="text-xs text-slate-400 font-mono">ID: #{student.id}</p>
                </div>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-blue-950/60 text-blue-400 font-medium border border-blue-800/60">
                Registered Student
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-4 border-t border-slate-800 text-sm">
              <div className="flex items-center gap-2.5 text-slate-300">
                <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="truncate">{student.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                <span>{student.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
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
            </div>
          </div>

          {/* Registrations & Payment History */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-400" />
                Course Registrations ({registrations.length})
              </h4>
            </div>

            {registrations.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-slate-800 bg-[#0d131f] text-slate-400 text-xs">
                This student has not registered for any courses yet.
              </div>
            ) : (
              <div className="space-y-3">
                {registrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="p-4 rounded-xl border border-slate-800 bg-[#0d131f] flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          {reg.course?.name || `Course #${reg.course_id}`}
                        </span>
                        <StatusBadge status={reg.status} type="registration" />
                      </div>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                        <span>Registration #{reg.id}</span>
                        <span>•</span>
                        <span>
                          {reg.registration_date
                            ? new Date(reg.registration_date).toLocaleDateString('en-IN')
                            : 'Date N/A'}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      {reg.payment && (
                        <div>
                          <span className="text-xs text-slate-400 block">Stripe Payment</span>
                          <span className="text-sm font-bold text-emerald-400">
                            ₹{reg.payment.amount_inr?.toLocaleString('en-IN') || '0'}
                          </span>
                        </div>
                      )}
                    </div>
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
              Close Window
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
