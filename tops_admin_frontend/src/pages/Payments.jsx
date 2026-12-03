
import React, { useEffect, useState } from 'react';
import { CreditCard, Search, Eye, RefreshCw } from 'lucide-react';
import { paymentService } from '../services/paymentService';
import Pagination from '../components/common/Pagination';
import StatusBadge from '../components/common/StatusBadge';
import PaymentDetailModal from '../components/modals/PaymentDetailModal';
import { useToast } from '../context/ToastContext';

export default function Payments() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const { showError } = useToast();

  // Fetch payment records
  const fetchPayments = async () => {
    setIsLoading(true);

    try {
      const res = await paymentService.searchPayments({
        search: searchQuery,
        status: statusFilter,
        page,
        page_size: pageSize,
      });

      setRows(Array.isArray(res.data) ? res.data : []);
      setTotal(res.total || 0);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to load payments');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [page, pageSize, searchQuery, statusFilter]);

  // Normalize detail response for the modal
  const normalizePaymentDetail = (payment) => {
    if (!payment) return null;

    const student =
      payment.student ||
      payment.registration?.student ||
      {
        full_name: payment.student_name,
        email: payment.student_email,
        phone: payment.student_phone,
      };

    const course =
      payment.course ||
      payment.registration?.course ||
      {
        name: payment.course_name,
        category: payment.course_category,
        duration: payment.course_duration,
      };

    return {
      ...payment,
      payment_id: payment.payment_id || payment.id,
      student,
      course,
    };
  };

  // View payment details
  const handleView = async (row) => {
    const paymentId = row.payment_id || row.id;

    setIsDetailOpen(true);
    setIsLoadingDetail(true);
    setDetailData(normalizePaymentDetail(row));

    try {
      const res = await paymentService.getPaymentDetail(paymentId);

      const detail = res.data || res;

      setDetailData(normalizePaymentDetail(detail));
    } catch (err) {
      // If detail API fails, retain the information already available
      // in the payment table instead of closing the modal.
      setDetailData(normalizePaymentDetail(row));
      showError(err.friendlyMessage || 'Failed to fetch payment details');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-6">

      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CreditCard className="w-6 h-6 text-blue-400" />
            Payment Management
          </h1>

          <p className="text-sm text-slate-400 mt-1">
            Real-time Stripe checkout transactions and revenue receipts.
          </p>
        </div>

        <div>
          <button
            onClick={fetchPayments}
            disabled={isLoading}
            className="p-2 text-slate-400 hover:text-white bg-[#111726] border border-slate-800 rounded-xl hover:border-slate-700 transition-colors"
            title="Refresh payments"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-400' : ''
                }`}
            />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">

        {/* Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearchQuery(searchTerm.trim());
          }}
          className="relative w-full sm:w-80"
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search student, email, or course..."
            className="w-full pl-9 pr-20 py-2 rounded-xl bg-[#0d131f] border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />

          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg transition-colors"
          >
            Search
          </button>
        </form>

        {/* Status Filter and Total */}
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
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="expired">Expired</option>
          </select>

          <div className="text-xs text-slate-400 font-medium">
            Total: <span className="font-bold text-white">{total}</span>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">

            {/* Table Header */}
            <thead>
              <tr className="border-b border-slate-800 bg-[#0d131f] text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-6">Payment ID</th>
                <th className="py-3.5 px-6">Student</th>
                <th className="py-3.5 px-6">Course</th>
                <th className="py-3.5 px-6">Amount</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-800/80 text-sm">

              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                      <span>Loading payment records...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                    <CreditCard className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                    No payment records found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const paymentId = row.payment_id || row.id;

                  // Backend search API returns flat fields
                  const studentName =
                    row.student_name ||
                    row.student?.full_name ||
                    row.student?.name ||
                    row.registration?.student?.full_name ||
                    'N/A';

                  const studentEmail =
                    row.student_email ||
                    row.student?.email ||
                    row.registration?.student?.email ||
                    'N/A';

                  const courseName =
                    row.course_name ||
                    row.course?.name ||
                    row.registration?.course?.name ||
                    'N/A';

                  const amount =
                    row.amount_inr ??
                    (row.amount_paise != null
                      ? row.amount_paise / 100
                      : row.amount ?? 0);

                  const dateStr = row.created_at || row.paid_at;

                  return (
                    <tr
                      key={paymentId}
                      className="hover:bg-slate-800/40 transition-colors"
                    >

                      {/* Payment ID */}
                      <td className="py-4 px-6 font-mono text-xs font-bold text-slate-400">
                        #{paymentId}
                      </td>

                      {/* Student */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-white leading-tight">
                          {studentName}
                        </div>
                        <div className="text-xs text-slate-400">
                          {studentEmail}
                        </div>
                      </td>

                      {/* Course */}
                      <td className="py-4 px-6">
                        <div className="font-semibold text-white">
                          {courseName}
                        </div>
                        <div className="text-xs text-slate-400">
                          {row.course?.category ||
                            row.course_category ||
                            'Curriculum'}
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-6 font-bold text-emerald-400">
                        ₹{Number(amount || 0).toLocaleString('en-IN')}
                        <span className="text-[10px] text-slate-400 ml-1 font-mono uppercase">
                          {row.currency || 'INR'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        <StatusBadge status={row.status} type="payment" />
                      </td>

                      {/* Date */}
                      <td className="py-4 px-6 text-xs text-slate-400">
                        {dateStr
                          ? new Date(dateStr).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                          : 'N/A'}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleView(row)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800 transition-colors"
                          title="View Payment Breakdown"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={page}
          pageSize={pageSize}
          totalItems={total}
          totalPages={totalPages}
          onPageChange={(p) => setPage(p)}
          loading={isLoading}
        />
      </div>

      {/* Payment Details Modal */}
      <PaymentDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        data={detailData}
        isLoading={isLoadingDetail}
      />

    </div>
  );
}
