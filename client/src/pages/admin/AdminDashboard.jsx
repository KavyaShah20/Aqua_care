import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  UserCog,
  Wrench,
  IndianRupee,
  MessageSquareWarning,
  Star,
  CalendarClock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import useAdminStore from '../../store/adminStore';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';

const COLORS = ['#f59e0b', '#3b82f6', '#6366f1', '#10b981'];

const AdminDashboard = () => {
  const { dashboardData, dashboardLoading, fetchDashboard } = useAdminStore();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (dashboardLoading || !dashboardData) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { stats, charts, recentServices } = dashboardData;

  // Prepare pie chart data from servicesByStatus
  const pieData = Object.entries(charts.servicesByStatus || {}).map(
    ([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1).replace('-', ' '),
      value,
    })
  );

  return (
    <div className="space-y-6" id="admin-dashboard">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Dashboard</h2>
        <p className="text-sm text-slate-500 mt-1">
          Overview of your business performance
        </p>
      </div>

      {/* Stats Cards */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <StatCard
          title="Total Clients"
          value={stats.totalClients}
          icon={<Users size={22} />}
          color="blue"
          onClick={() => navigate('/admin/clients')}
        />
        <StatCard
          title="Total Employees"
          value={stats.totalEmployees}
          icon={<UserCog size={22} />}
          color="purple"
          onClick={() => navigate('/admin/employees')}
        />
        <StatCard
          title="Pending Services"
          value={stats.pendingServices}
          icon={<Wrench size={22} />}
          color="amber"
          onClick={() => navigate('/admin/services')}
        />
        <StatCard
          title="Monthly Revenue"
          value={`₹${(stats.monthlyRevenue || 0).toLocaleString()}`}
          icon={<IndianRupee size={22} />}
          color="green"
        />
      </motion.div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Open Complaints"
          value={stats.openComplaints}
          icon={<MessageSquareWarning size={22} />}
          color="rose"
          onClick={() => navigate('/admin/complaints')}
        />
        <StatCard
          title="Average Rating"
          value={stats.averageRating ? `${stats.averageRating} ★` : 'N/A'}
          icon={<Star size={22} />}
          color="amber"
        />
        <StatCard
          title="Schedule Requests"
          value={stats.pendingScheduleChanges || 0}
          icon={<CalendarClock size={22} />}
          color="indigo"
          onClick={() => navigate('/admin/schedule-requests')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend - Line Chart */}
        <motion.div
          className="lg:col-span-2 bg-white rounded-xl border border-slate-100 p-6 shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <h3 className="text-sm font-semibold text-slate-700 mb-4">
            Revenue & Services Trend
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={charts.revenueTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  fontSize: '13px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#0ea5e9"
                strokeWidth={2.5}
                dot={{ fill: '#0ea5e9', r: 4 }}
                activeDot={{ r: 6 }}
                name="Revenue (₹)"
              />
              <Line
                type="monotone"
                dataKey="services"
                stroke="#8b5cf6"
                strokeWidth={2}
                dot={{ fill: '#8b5cf6', r: 3 }}
                name="Services"
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Services by Status - Pie Chart */}
        <motion.div
          className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <h3 className="text-sm font-semibold text-slate-700 mb-4">
            Services by Status
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                dataKey="value"
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(0)}%`
                }
                labelLine={{ stroke: '#94a3b8' }}
              >
                {pieData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Recent Services Table */}
      <motion.div
        className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.3 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-700">
            Recent Services
          </h3>
          <button
            onClick={() => navigate('/admin/services')}
            className="text-sm text-sky-500 hover:text-sky-600 font-medium"
          >
            View All →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" id="recent-services-table">
            <thead>
              <tr className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                <th className="pb-3 pr-4">Client</th>
                <th className="pb-3 pr-4">Employee</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Date</th>
                <th className="pb-3">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentServices?.map((svc) => (
                <tr
                  key={svc._id}
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="py-3 pr-4 text-sm text-slate-700">
                    {svc.client?.name || 'N/A'}
                  </td>
                  <td className="py-3 pr-4 text-sm text-slate-500">
                    {svc.employee?.name || 'Unassigned'}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={svc.status} size="xs" />
                  </td>
                  <td className="py-3 pr-4 text-sm text-slate-500">
                    {svc.scheduledDate
                      ? new Date(svc.scheduledDate).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="py-3 text-sm font-medium text-slate-700">
                    ₹{(svc.totalCost || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
              {(!recentServices || recentServices.length === 0) && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-sm text-slate-400"
                  >
                    No recent services
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
