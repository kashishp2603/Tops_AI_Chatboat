import React from 'react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { CreditCard, Calendar, User, BookOpen, ShieldCheck, Clock } from 'lucide-react';

export default function PaymentDetailModal({ isOpen, onClose, data, isLoading }) {
  if (!isOpen) return null;

  const paymentId = data?.payment_id || data?.id;
  const student = data?.student || data?.registration?.student;
  const course = data?.course || data?.registration?.course;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={data ? `Payment Details: #${paymentId}` : 'Payment Details'}
      size="lg"
    >
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Loading payment transaction...</span>
        </div>
      ) : !data ? (
        <div className="text-center py-8 text-slate-400 text-sm">No payment record found.</div>
      ) : (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="p-5 rounded-xl bg-[#0d131f] border border-slate-800">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <span className="text-xs font-mono font-bold text-slate-400">PAYMENT #{paymentId}</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  ₹{data.amount_inr?.toLocaleString('en-IN') || '0'}
                  <span className="text-xs font-medium text-slate-400 ml-1.5 uppercase">{data.currency || 'INR'}</span>
                </div>
              </div>
              <StatusBadge status={data.status} type="payment" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-800 text-xs">
              <div>
                <span className="text-slate-500">Registration ID:</span>
                <p className="font-medium text-white font-mono">
                  #{data.registration_id || data.registration?.id || '—'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Initiated:</span>
                <p className="font-medium text-slate-300">
                  {data.created_at ? new Date(data.created_at).toLocaleString('en-IN') : 'N/A'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Completed:</span>
                <p className="font-medium text-slate-300">
                  {data.paid_at ? (
                    <span className="text-emerald-400 font-semibold">{new Date(data.paid_at).toLocaleString('en-IN')}</span>
                  ) : (
                    <span className="text-amber-400">Awaiting Settlement</span>
                  )}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Stripe Gateway:</span>
                <p className="font-mono text-slate-300 truncate">
                  {data.stripe_session_id || data.stripe_payment_intent_id || 'Direct Session'}
                </p>
              </div>
            </div>
          </div>

          {/* Student & Course Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-800 bg-[#0d131f]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-400" />
                Payer Information
              </h4>
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-white text-sm">{student?.full_name || student?.name || 'N/A'}</div>
                <div className="text-slate-300">{student?.email || 'N/A'}</div>
                <div className="text-slate-400">{student?.phone || 'N/A'}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-[#0d131f]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-purple-400" />
                Course Enrolled
              </h4>
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-white text-sm">{course?.name || 'N/A'}</div>
                <div className="text-slate-300">{course?.category || 'Curriculum'}</div>
                <div className="text-slate-400">{course?.duration || 'N/A'}</div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
