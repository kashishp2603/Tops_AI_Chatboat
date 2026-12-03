import React, { useEffect, useState } from 'react';
import { BarChart3, RefreshCw, IndianRupee, Users, BookOpen, ClipboardList, CreditCard } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { reportService } from '../services/reportService';
import MetricCard from '../components/common/MetricCard';
import { useToast } from '../context/ToastContext';

const PIE_COLORS = {
  paid: '#10b981',
  pending: '#f59e0b',
  failed: '#ef4444',
  expired: '#64748b',
};

export default function Reports() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { showError } = useToast();

  const fetchReports = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const res = await reportService.getReportsOverview();
      setData(res.data || res);
    } catch (err) {
      showError(err.friendlyMessage || 'Failed to load reports');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const paymentCounts = data?.payment_status_counts || {};
  const pieData = Object.entries(paymentCounts)
    .map(([name, value]) => ({ name, value, color: PIE_COLORS[name] || '#94a3b8' }))
    .filter((item) => item.value > 0);

  const courseChart = (data?.course_breakdown || [])
    .slice()
    .sort((a, b) => (b.revenue_inr || 0) - (a.revenue_inr || 0))
    .slice(0, 8)
    .map((course) => ({
      name: course.course_name?.length > 18 ? `${course.course_name.slice(0, 18)}…` : course.course_name,
      revenue: course.revenue_inr || 0,
      registrations: course.registrations || 0,
    }));

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-blue-400" />
            Reports & Analytics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real telemetry from backend reports endpoint. Revenue is calculated on verified successful payments.
          </p>
        </div>
        <button
          onClick={() => fetchReports(true)}
          disabled={isRefreshing || isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-300 bg-[#111726] border border-slate-700 rounded-lg shadow-sm hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <MetricCard title="Total Students" value={isLoading ? '...' : (data?.students ?? 0).toLocaleString()} icon={Users} color="blue" />
        <MetricCard title="Total Courses" value={isLoading ? '...' : (data?.courses_total ?? 0).toLocaleString()} icon={BookOpen} color="indigo" />
        <MetricCard title="Active Courses" value={isLoading ? '...' : (data?.courses_active ?? 0).toLocaleString()} icon={BookOpen} color="emerald" />
        <MetricCard
          title="Registrations"
          value={isLoading ? '...' : (data?.registrations_total ?? 0).toLocaleString()}
          icon={ClipboardList}
          color="purple"
        />
        <MetricCard
          title="Total Payments"
          value={isLoading ? '...' : (data?.payments_total ?? 0).toLocaleString()}
          icon={CreditCard}
          color="slate"
        />
        <MetricCard
          title="Collected Revenue"
          value={isLoading ? '...' : `₹${(data?.revenue_inr || 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          color="emerald"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Course Revenue Chart */}
        <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-white tracking-tight">Revenue by Course Offering</h2>
            <p className="text-xs text-slate-400 mt-1">Top grossing course programs (INR)</p>
          </div>

          <div className="h-72">
            {isLoading ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Loading metrics...</div>
            ) : courseChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courseChart} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} interval={0} angle={-15} textAnchor="end" />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(val) => `₹${val / 1000}k`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d131f',
                      border: '1px solid #1e293b',
                      borderRadius: '0.75rem',
                      color: '#f1f5f9',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`₹${val.toLocaleString('en-IN')}`, 'Revenue']}
                  />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No revenue records available.
              </div>
            )}
          </div>
        </div>

        {/* Payment Status Breakdown */}
        <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-white tracking-tight">Payment Status Proportions</h2>
            <p className="text-xs text-slate-400 mt-1">Distribution across Stripe checkout statuses</p>
          </div>

          <div className="h-72 flex items-center justify-center">
            {isLoading ? (
              <div className="text-xs text-slate-400">Loading breakdown...</div>
            ) : pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={65} outerRadius={90} paddingAngle={4} dataKey="value">
                    {pieData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d131f',
                      border: '1px solid #1e293b',
                      borderRadius: '0.75rem',
                      color: '#f1f5f9',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val) => <span className="text-xs text-slate-300 ml-1 capitalize">{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-400">No payment transaction records found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
