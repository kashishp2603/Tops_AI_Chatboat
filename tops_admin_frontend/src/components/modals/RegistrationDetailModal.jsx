
import React from 'react';
import { X, ClipboardList, Loader2 } from 'lucide-react';

export default function RegistrationDetailModal({
  isOpen,
  onClose,
  data,
  isLoading,
}) {
  if (!isOpen) return null;

  const registration = data?.data || data || {};

  const fields = [
    ['Registration ID', registration.id ?? registration.registration_id],
    ['Student ID', registration.student_id],
    ['Student Name', registration.student_name || registration.full_name || registration.student?.full_name],
    ['Email', registration.email || registration.student?.email],
    ['Phone', registration.phone || registration.student?.phone],
    ['Course ID', registration.course_id],
    ['Course Name', registration.course_name || registration.course?.name],
    ['Course Category', registration.course_category || registration.course?.category],
    ['Registration Date', registration.registration_date || registration.created_at],
    ['Registration Status', registration.status],
    [
      'Payment Status',
      Array.isArray(registration.payment_statuses)
        ? registration.payment_statuses.join(', ')
        : registration.payment_status || registration.payment?.status || 'N/A'
    ],
  ];

  const formatValue = (value) => {
    if (!value) return 'N/A';

    if (typeof value === 'string' && value.includes('T')) {
      const date = new Date(value);

      if (!isNaN(date.getTime())) {
        return date.toLocaleString('en-IN');
      }
    }

    return String(value);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#111726] border border-slate-800 rounded-2xl shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <ClipboardList className="w-5 h-5 text-blue-400" />

            <div>
              <h2 className="text-lg font-bold text-white">
                Registration Details
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                Student registration information
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5">

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
              <p>Loading registration details...</p>
            </div>
          ) : !data ? (
            <div className="text-center text-slate-400 py-10">
              No registration details found.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {fields.map(([label, value]) => (
                <div
                  key={label}
                  className="bg-[#0d131f] border border-slate-800 rounded-xl p-4"
                >
                  <p className="text-xs font-medium text-slate-400 mb-2">
                    {label}
                  </p>

                  <p className="text-sm font-semibold text-white break-words">
                    {formatValue(value)}
                  </p>
                </div>
              ))}

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex justify-end p-5 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-white text-sm font-medium hover:bg-slate-700 transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
