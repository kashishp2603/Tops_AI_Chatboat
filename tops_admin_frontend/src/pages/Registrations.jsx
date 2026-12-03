
import React, { useEffect, useState } from 'react';
import { ClipboardList, Search, Eye, RefreshCw } from 'lucide-react';
import { registrationService } from '../services/registrationService';
import Pagination from '../components/common/Pagination';
import StatusBadge from '../components/common/StatusBadge';
import RegistrationDetailModal from '../components/modals/RegistrationDetailModal';
import { useToast } from '../context/ToastContext';

export default function Registrations() {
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

  // Fetch Registration Records
  const fetchRegistrations = async () => {
    setIsLoading(true);

    try {
      const res = await registrationService.getRegistrations({
        search: searchQuery,
        status: statusFilter,
        page,
        page_size: pageSize,
      });

      setRows(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to load registrations');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, [page, pageSize, searchQuery, statusFilter]);

  // View Registration Details
  const handleView = async (row) => {
    setIsDetailOpen(true);
    setIsLoadingDetail(true);
    setDetailData(null);

    try {
      const res = await registrationService.getRegistrationDetail(row.id);
      setDetailData(res.data || res);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to fetch registration details');
      setIsDetailOpen(false);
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
            <ClipboardList className="w-6 h-6 text-blue-400" />
            Registration Records
          </h1>

          <p className="text-sm text-slate-400 mt-1">
            Review student-course applications. Payment statuses reflect authentic backend records.
          </p>
        </div>

        <div>
          <button
            onClick={() => fetchRegistrations()}
            disabled={isLoading}
            className="p-2 text-slate-400 hover:text-white bg-[#111726] border border-slate-800 rounded-xl hover:border-slate-700 transition-colors"
            title="Refresh registrations"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-400' : ''
                }`}
            />
          </button>
        </div>

      </div>

      {/* Search and Filter */}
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
            placeholder="Search student, email or course..."
            className="w-full pl-9 pr-20 py-2 rounded-xl bg-[#0d131f] border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />

          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg transition-colors"
          >
            Search
          </button>
        </form>

        {/* Status Filter */}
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
            <option value="pending_payment">Pending Payment</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <div className="text-xs text-slate-400 font-medium">
            Total: <span className="font-bold text-white">{total}</span>
          </div>

        </div>
      </div>

      {/* Registrations Table */}
      <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">

            {/* Table Header */}
            <thead>
              <tr className="border-b border-slate-800 bg-[#0d131f] text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-6">ID</th>
                <th className="py-3.5 px-6">Student</th>
                <th className="py-3.5 px-6">Course</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-800/80 text-sm">

              {isLoading ? (

                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                      <span>Loading registration records...</span>
                    </div>
                  </td>
                </tr>

              ) : rows.length === 0 ? (

                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                    <ClipboardList className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                    No registration records found.
                  </td>
                </tr>

              ) : (

                rows.map((row) => (

                  <tr
                    key={row.id}
                    className="hover:bg-slate-800/40 transition-colors"
                  >

                    {/* Registration ID */}
                    <td className="py-4 px-6 font-mono text-xs font-bold text-slate-400">
                      #{row.id}
                    </td>

                    {/* Student Details */}
                    <td className="py-4 px-6">

                      <div className="font-bold text-white leading-tight">
                        {row.student_name || 'N/A'}
                      </div>

                      <div className="text-xs text-slate-400">
                        {row.email || 'N/A'}
                      </div>

                      <div className="text-xs text-slate-500 mt-1">
                        {row.phone || 'N/A'}
                      </div>

                    </td>

                    {/* Course Details */}
                    <td className="py-4 px-6">

                      <div className="font-semibold text-white">
                        {row.course_name || 'N/A'}
                      </div>

                      <div className="text-xs text-slate-400">
                        Course ID: {row.course_id ?? 'N/A'}
                      </div>

                    </td>

                    {/* Registration Date */}
                    <td className="py-4 px-6 text-xs text-slate-400">
                      {row.registration_date
                        ? new Date(row.registration_date).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                        : 'N/A'}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6">
                      <StatusBadge
                        status={row.status}
                        type="registration"
                      />
                    </td>

                    {/* View Details */}
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => handleView(row)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800 transition-colors"
                        title="View Registration Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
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
          totalPages={totalPages}
          onPageChange={(p) => setPage(p)}
          loading={isLoading}
        />

      </div>

      {/* Registration Detail Modal */}
      <RegistrationDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        data={detailData}
        isLoading={isLoadingDetail}
      />

    </div>
  );
}
