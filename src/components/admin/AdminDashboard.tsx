import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  CreditCard,
  IndianRupee,
  Clock,
  MessageSquareWarning,
  UserPlus,
  RefreshCw,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Tv,
  Wifi,
  ChevronRight
} from 'lucide-react';
import { Storage } from '../../lib/storage';
import { fetchConnectionRequestsFromSupabase } from '../../services/connectionRequestService';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  CartesianGrid
} from 'recharts';

interface AdminDashboardProps {
  onNavigate: (tab: string, filter?: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const [customers, setCustomers] = useState(() => Storage.getCustomers());
  const [payments, setPayments] = useState(() => Storage.getPayments());
  const [complaints, setComplaints] = useState(() => Storage.getComplaints());
  const [renewals, setRenewals] = useState(() => Storage.getRenewals());
  const [plans, setPlans] = useState(() => Storage.getPlans());

  // Subscribe to storage changes (triggers when Realtime events or local operations occur)
  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      setCustomers(Storage.getCustomers());
      setPayments(Storage.getPayments());
      setComplaints(Storage.getComplaints());
      setRenewals(Storage.getRenewals());
      setPlans(Storage.getPlans());
    });

    // Ensure initial fetch from Supabase is loaded into state
    fetchConnectionRequestsFromSupabase().then(() => {
      setCustomers(Storage.getCustomers());
    });

    return unsub;
  }, []);

  // Metrics Calculations
  const totalCustomers = customers.length;
  const activeCustomers = customers.filter((c) => c.status === 'Active').length;
  const inactiveCustomers = customers.filter((c) => c.status === 'Inactive' || c.status === 'Expired').length;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayCollections = payments
    .filter((p) => p.paymentStatus === 'Success' && p.paidAt.startsWith(todayStr))
    .reduce((sum, p) => sum + p.amount, 0);

  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const monthlyRevenue = payments
    .filter((p) => p.paymentStatus === 'Success' && p.paidAt.startsWith(currentMonthStr))
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingPaymentsCount = customers.filter((c) => c.outstandingBalance > 0).length;

  const activeComplaintsCount = complaints.filter(
    (c) => c.status === 'Open' || c.status === 'Pending' || c.status === 'In Progress'
  ).length;

  const pendingRenewalsCount = renewals.filter((r) => r.status === 'Pending').length;
  const pendingRegistrationsCount = customers.filter((c) => c.status === 'Pending').length;

  // Expiring soon (within 7 days)
  const nowMs = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const expiringSoonCount = customers.filter((c) => {
    if (!c.planExpiryDate) return false;
    const expMs = new Date(c.planExpiryDate).getTime();
    return expMs > nowMs && expMs - nowMs <= sevenDaysMs;
  }).length;

  // 10 Clickable KPI Cards Config
  const kpiCards = [
    {
      id: 'total-customers',
      title: 'Total Customers',
      value: totalCustomers,
      subtitle: 'Registered subscribers',
      icon: Users,
      color: 'from-sky-500 to-blue-600',
      tab: 'customers',
      filter: 'all',
    },
    {
      id: 'active-customers',
      title: 'Active Subscribers',
      value: activeCustomers,
      subtitle: `${Math.round((activeCustomers / (totalCustomers || 1)) * 100)}% active rate`,
      icon: UserCheck,
      color: 'from-emerald-500 to-teal-600',
      tab: 'customers',
      filter: 'Active',
    },
    {
      id: 'inactive-customers',
      title: 'Inactive / Expired',
      value: inactiveCustomers,
      subtitle: 'Requires follow-up',
      icon: UserX,
      color: 'from-rose-500 to-pink-600',
      tab: 'customers',
      filter: 'Inactive',
    },
    {
      id: 'today-collections',
      title: "Today's Collections",
      value: `₹${todayCollections.toLocaleString('en-IN')}`,
      subtitle: 'Daily cash & online',
      icon: IndianRupee,
      color: 'from-indigo-500 to-purple-600',
      tab: 'payments',
      filter: 'today',
    },
    {
      id: 'monthly-revenue',
      title: 'Monthly Revenue',
      value: `₹${monthlyRevenue.toLocaleString('en-IN')}`,
      subtitle: 'Current billing period',
      icon: TrendingUp,
      color: 'from-cyan-500 to-blue-500',
      tab: 'payments',
      filter: 'month',
    },
    {
      id: 'pending-payments',
      title: 'Pending Payments',
      value: pendingPaymentsCount,
      subtitle: 'Outstanding dues',
      icon: Clock,
      color: 'from-amber-500 to-orange-600',
      tab: 'customers',
      filter: 'pending_balance',
    },
    {
      id: 'pending-registrations',
      title: 'Pending Registrations',
      value: pendingRegistrationsCount,
      subtitle: 'New connection requests',
      icon: Clock,
      color: 'from-amber-500 to-amber-600',
      tab: 'customers',
      filter: 'Pending',
    },
    {
      id: 'active-complaints',
      title: 'Active Complaints',
      value: activeComplaintsCount,
      subtitle: 'Tickets in queue',
      icon: MessageSquareWarning,
      color: 'from-rose-500 to-red-600',
      tab: 'complaints',
      filter: 'open',
    },
    {
      id: 'renewal-requests',
      title: 'Renewal Requests',
      value: pendingRenewalsCount,
      subtitle: 'Pending admin approval',
      icon: RefreshCw,
      color: 'from-violet-500 to-purple-600',
      tab: 'payments',
      filter: 'renewals',
    },
    {
      id: 'expiring-soon',
      title: 'Expiring Soon',
      value: expiringSoonCount,
      subtitle: 'Expires within 7 days',
      icon: AlertTriangle,
      color: 'from-orange-500 to-amber-600',
      tab: 'customers',
      filter: 'expiring_soon',
    },
    {
      id: 'total-plans',
      title: 'Active Plans',
      value: plans.filter((p) => p.status === 'Active').length,
      subtitle: 'Cable & Fiber offers',
      icon: Tv,
      color: 'from-teal-500 to-emerald-600',
      tab: 'plans',
      filter: 'active',
    },
  ];

  // Revenue Trend Chart Data (Last 6 Months)
  const revenueChartData = [
    { month: 'Feb', revenue: 42500, collections: 41000 },
    { month: 'Mar', revenue: 48000, collections: 46500 },
    { month: 'Apr', revenue: 52000, collections: 51200 },
    { month: 'May', revenue: 59000, collections: 58000 },
    { month: 'Jun', revenue: 64500, collections: 63000 },
    { month: 'Jul', revenue: monthlyRevenue || 68200, collections: (monthlyRevenue || 68200) - 1500 },
  ];

  // Connection Type Distribution Data
  const connectionTypeCounts = {
    'Cable TV': customers.filter((c) => c.connectionType === 'Cable TV').length,
    'Broadband': customers.filter((c) => c.connectionType === 'High-Speed Broadband').length,
    'Combo Pack': customers.filter((c) => c.connectionType === 'Combo (Cable + Broadband)').length,
  };

  const connectionPieData = [
    { name: 'Cable TV', value: connectionTypeCounts['Cable TV'] || 4 },
    { name: 'Broadband', value: connectionTypeCounts['Broadband'] || 3 },
    { name: 'Combo Pack', value: connectionTypeCounts['Combo Pack'] || 5 },
  ];
  const PIE_COLORS = ['#0284c7', '#06b6d4', '#8b5cf6'];

  // Area-wise Distribution
  const areaData = [
    { area: 'Anna Nagar', count: customers.filter((c) => c.area === 'Anna Nagar').length },
    { area: 'KK Nagar', count: customers.filter((c) => c.area === 'KK Nagar').length },
    { area: 'T Nagar', count: customers.filter((c) => c.area === 'T Nagar').length },
    { area: 'Velachery', count: customers.filter((c) => c.area === 'Velachery').length },
    { area: 'Tambaram', count: customers.filter((c) => c.area === 'Tambaram').length },
    { area: 'Adyar', count: customers.filter((c) => c.area === 'Adyar').length },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Pending Connection Approval Alert Banner */}
      {pendingRegistrationsCount > 0 && (
        <div className="p-4 rounded-3xl bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {pendingRegistrationsCount} New Connection Registration {pendingRegistrationsCount === 1 ? 'Request' : 'Requests'}
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  ACTION REQUIRED
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                New applicants have registered connection details and are waiting for your approval before joining the active customer list.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('customers', 'Pending')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs shadow-md shadow-amber-500/20 shrink-0 transition-all flex items-center space-x-1.5"
          >
            <span>Approve Requests</span>
            <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-bold">{pendingRegistrationsCount}</span>
          </button>
        </div>
      )}
      <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-slate-900 via-sky-950 to-blue-950 border border-slate-800 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative z-10">
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-[11px] font-bold mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>SR Cable Vision Live Command Center</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">Welcome, Kiruba Jini R</h2>
          <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
            Managing subscriber connections, billing collections, and complaint resolutions across Chennai zones.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5 relative z-10 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onNavigate('customers', 'add')}
            className="flex-1 sm:flex-none px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-lg shadow-sky-500/25 flex items-center justify-center space-x-1.5 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('payments', 'collect')}
            className="flex-1 sm:flex-none px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 flex items-center justify-center space-x-1.5 transition-all"
          >
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>Collect Payment</span>
          </button>
        </div>
      </div>

      {/* 10 Clickable Dashboard KPI Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 uppercase tracking-wider">
            Operational Summary Cards
          </h3>
          <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">10 Active Metrics</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                onClick={() => onNavigate(card.tab, card.filter)}
                className="group p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 dark:hover:border-sky-500/50 shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className={`p-2 sm:p-2.5 rounded-xl bg-gradient-to-tr ${card.color} text-white shadow-xs shrink-0`}>
                      <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 block truncate">
                    {card.title}
                  </span>
                  <div className="text-base sm:text-xl font-black text-slate-900 dark:text-white mt-0.5 sm:mt-1 tracking-tight truncate">
                    {card.value}
                  </div>
                </div>
                <p className="text-[9px] sm:text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 sm:mt-2 truncate">
                  {card.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend Area Chart */}
        <div className="lg:col-span-2 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">Revenue & Collection Trends</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Monthly breakdown for SR Cable Vision</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline flex items-center space-x-1"
            >
              <span>View Full Report</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  formatter={(val: any) => [`₹${val.toLocaleString()}`, 'Amount']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#0284c7" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Subscription Connection Type Pie Chart */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">Subscription Share</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">Cable TV vs Broadband vs Combo</p>

            <div className="h-44 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={connectionPieData}
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {connectionPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {connectionPieData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx] }} />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-slate-900 dark:text-white">{item.value} users</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Area Collections & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Area-wise Subscriber Bar Chart */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">Subscribers by Area Zone</h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">Distribution across key Chennai localities</p>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <XAxis dataKey="area" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Action Panel & Expiring Alerts */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">Recent Complaints & Urgent Tickets</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">Priority issues requiring technician dispatch</p>

            <div className="space-y-2.5">
              {complaints.slice(0, 3).map((cmp) => (
                <div
                  key={cmp.id}
                  onClick={() => onNavigate('complaints')}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:border-sky-500/50 cursor-pointer transition-all flex items-center justify-between"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[10px] font-bold text-sky-600 dark:text-sky-400">{cmp.ticketNo}</span>
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                        {cmp.priority}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">{cmp.subject}</p>
                    <p className="text-[10px] text-slate-500 truncate">{cmp.customerName} • {cmp.area}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                    {cmp.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline flex items-center space-x-1"
            >
              <span>Manage All Complaints Ticket Queue</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
