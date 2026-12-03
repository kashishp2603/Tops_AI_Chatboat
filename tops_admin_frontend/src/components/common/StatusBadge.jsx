import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle, Archive, ShieldCheck } from 'lucide-react';

export default function StatusBadge({ status, type = 'payment' }) {
  if (status === null || status === undefined) {
    return <span className="text-slate-500 text-xs">—</span>;
  }

  const s = String(status).toLowerCase().trim();

  // 1. Payment status styles
  if (type === 'payment') {
    if (s === 'paid') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          Paid
        </span>
      );
    }
    if (s === 'pending') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950/60 text-amber-400 border border-amber-800/60">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          Pending
        </span>
      );
    }
    if (s === 'failed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-950/60 text-rose-400 border border-rose-800/60">
          <XCircle className="w-3.5 h-3.5 text-rose-400" />
          Failed
        </span>
      );
    }
    if (s === 'expired') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800/80 text-slate-400 border border-slate-700">
          <AlertTriangle className="w-3.5 h-3.5 text-slate-400" />
          Expired
        </span>
      );
    }
  }

  // 2. Course active/archived status
  if (type === 'course') {
    if (status === true || s === 'active' || s === 'true') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          Active
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800/80 text-slate-400 border border-slate-700">
        <Archive className="w-3.5 h-3.5 text-slate-400" />
        Archived
      </span>
    );
  }

  // 3. Registration status
  if (type === 'registration') {
    if (s === 'paid' || s === 'completed' || s === 'confirmed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          Paid / Active
        </span>
      );
    }
    if (s === 'pending' || s === 'pending_payment') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950/60 text-amber-400 border border-amber-800/60">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          Pending Payment
        </span>
      );
    }
    if (s === 'cancelled' || s === 'failed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-950/60 text-rose-400 border border-rose-800/60">
          <XCircle className="w-3.5 h-3.5 text-rose-400" />
          Cancelled
        </span>
      );
    }
  }

  // Fallback generic badge
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800/80 text-slate-300 border border-slate-700 capitalize">
      {s}
    </span>
  );
}
