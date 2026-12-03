import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  BookOpen, 
  ClipboardList, 
  CreditCard, 
  IndianRupee, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  XCircle,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip as RechartsTooltip, 
  Legend 
} from 'recharts';
import { dashboardService } from '../services/dashboardService';
import { reportService } from '../services/reportService';
import MetricCard from '../components/common/MetricCard';
import { useToast } from '../context/ToastContext';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { showError } = useToast();

  const fetchDashboardData = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const res = await dashboardService.getDashboard();
      setData(res.data);
      try {
        const reports = await reportService.getReportsOverview();
        setReportData(reports.data || reports);
      } catch {
        setReportData(null);
      }
    } catch (err) {
      showError(err.friendlyMessage || err.response?.data?.detail || 'Failed to load dashboard metrics');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Prepare chart data for payment status
  const paymentChartData = data ? [
    { name: 'Successful', value: data.successful_payments || 0, color: '#10b981' },
    { name: 'Pending', value: data.pending_payments || 0, color: '#f59e0b' },
    { name: 'Failed', value: data.failed_payments || 0, color: '#ef4444' },
    { name: 'Expired', value: data.expired_payments || 0, color: '#64748b' },
  ].filter(item => item.value > 0) : [];

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Overview Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time analytics and platform performance metrics for TOPS Technologies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={isRefreshing || isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-300 bg-[#111726] border border-slate-700 rounded-lg shadow-sm hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            Refresh Data
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <MetricCard
          title="Total Revenue"
          value={isLoading ? '...' : `₹${(data?.total_revenue_inr || 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          color="emerald"
          subtitle="Net received payments"
        />

        <MetricCard
          title="Total Students"
          value={isLoading ? '...' : (data?.total_students ?? 0).toLocaleString()}
          icon={Users}
          color="blue"
          subtitle="Enrolled student accounts"
        />

        <MetricCard
          title="Course Registrations"
          value={isLoading ? '...' : (data?.total_registrations ?? 0).toLocaleString()}
          icon={ClipboardList}
          color="purple"
          subtitle="All-time applications"
        />

        <MetricCard
          title="Courses Available"
          value={isLoading ? '...' : `${data?.active_courses ?? 0} / ${data?.total_courses ?? 0}`}
          icon={BookOpen}
          color="indigo"
          subtitle="Active / Total offerings"
        />

        <MetricCard
          title="Total Payments"
          value={isLoading ? '...' : (data?.total_payments ?? 0).toLocaleString()}
          icon={CreditCard}
          color="slate"
          subtitle={`${data?.successful_payments || 0} Successful transactions`}
        />

        <MetricCard
          title="Pending Payments"
          value={isLoading ? '...' : (data?.pending_payments ?? 0).toLocaleString()}
          icon={Clock}
          color="amber"
          subtitle="Awaiting checkout completion"
        />
      </div>

      {/* Analytics & Quick Insights Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Distribution Chart */}
        <div className="lg:col-span-1 bg-[#111726] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Payment Status Telemetry</h2>
            <p className="text-xs text-slate-400 mt-1">Breakdown of recorded checkout sessions</p>
          </div>

          <div className="h-60 my-4 flex items-center justify-center">
            {isLoading ? (
              <div className="text-xs text-slate-400">Loading payment breakdown...</div>
            ) : paymentChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {paymentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#0d131f',
                      border: '1px solid #1e293b',
                      borderRadius: '0.75rem',
                      color: '#f1f5f9',
                      fontSize: '12px'
                    }}
                    itemStyle={{ color: '#f1f5f9' }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle"
                    formatter={(val) => <span className="text-xs text-slate-300 ml-1">{val}</span>} 
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                <p className="text-xs text-slate-400">No payment transaction records found.</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-4 border-t border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-slate-400">Paid:</span>
              <span className="font-bold text-white">{data?.successful_payments || 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span className="text-slate-400">Pending:</span>
              <span className="font-bold text-white">{data?.pending_payments || 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              <span className="text-slate-400">Failed:</span>
              <span className="font-bold text-white">{data?.failed_payments || 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
              <span className="text-slate-400">Expired:</span>
              <span className="font-bold text-white">{data?.expired_payments || 0}</span>
            </div>
          </div>
        </div>

        {/* Top Courses & Quick Actions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Popular Courses by Registration */}
          <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-white tracking-tight">Top Courses by Revenue</h2>
                <p className="text-xs text-slate-400 mt-0.5">High-performing technical courses</p>
              </div>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
              >
                View all courses <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading course breakdown...</div>
            ) : reportData?.course_breakdown?.length > 0 ? (
              <div className="space-y-3">
                {reportData.course_breakdown.slice(0, 4).map((course, idx) => (
                  <div
                    key={course.course_id || idx}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[#0d131f] border border-slate-800/80 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 font-bold text-xs flex items-center justify-center">
                        #{idx + 1}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white leading-tight">{course.course_name}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {course.registrations || 0} enrollments
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold text-emerald-400">
                        ₹{(course.revenue_inr || 0).toLocaleString('en-IN')}
                      </span>
                      <span className="block text-[10px] text-slate-400 uppercase font-mono">Revenue</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-slate-400">
                No course revenue metrics available yet.
              </div>
            )}
          </div>

          {/* Quick Direct Link Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/students"
              className="p-4 rounded-xl bg-[#111726] border border-slate-800 hover:border-blue-500/40 hover:bg-[#161f33] transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
                    Student Records
                  </h4>
                  <p className="text-xs text-slate-400">Manage student profiles</p>
                </div>
              </div>
            </Link>

            <Link
              to="/registrations"
              className="p-4 rounded-xl bg-[#111726] border border-slate-800 hover:border-purple-500/40 hover:bg-[#161f33] transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">
                    Registrations
                  </h4>
                  <p className="text-xs text-slate-400">Track pending enrollments</p>
                </div>
              </div>
            </Link>

            <Link
              to="/payments"
              className="p-4 rounded-xl bg-[#111726] border border-slate-800 hover:border-emerald-500/40 hover:bg-[#161f33] transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">
                    Stripe Logs
                  </h4>
                  <p className="text-xs text-slate-400">Verify payments & status</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
