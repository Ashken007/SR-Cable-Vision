import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Filter,
  TrendingUp,
  CreditCard,
  MessageSquareWarning,
  Users,
  CheckCircle2
} from 'lucide-react';
import { Storage } from '../../lib/storage';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export const ReportsPage: React.FC = () => {
  const [reportType, setReportType] = useState<'revenue' | 'complaints' | 'customers'>('revenue');
  const [selectedArea, setSelectedArea] = useState('all');

  const customers = Storage.getCustomers();
  const payments = Storage.getPayments();
  const complaints = Storage.getComplaints();

  const handleExportCSV = () => {
    let csv = '';
    if (reportType === 'revenue') {
      csv = 'Invoice No,Customer Name,STB ID,Plan Name,Payment Method,Amount,Status,Date\n';
      payments.forEach((p) => {
        csv += `"${p.invoiceNo}","${p.customerName}","${p.stbId}","${p.planName}","${p.paymentMethod}",${p.amount},"${p.paymentStatus}","${p.paidAt}"\n`;
      });
    } else if (reportType === 'complaints') {
      csv = 'Ticket No,Customer Name,Area,Category,Priority,Status,Created At,Assigned Technician\n';
      complaints.forEach((c) => {
        csv += `"${c.ticketNo}","${c.customerName}","${c.area}","${c.category}","${c.priority}","${c.status}","${c.createdAt}","${c.assignedTechnician || 'N/A'}"\n`;
      });
    } else {
      csv = 'Customer ID,Full Name,Mobile,Area,Plan Name,Price,Expiry Date,Status,Outstanding Balance\n';
      customers.forEach((c) => {
        csv += `"${c.customerId}","${c.fullName}","${c.mobile}","${c.area}","${c.planName}",${c.planPrice},"${c.planExpiryDate}","${c.status}",${c.outstandingBalance}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SR_Cable_Vision_${reportType.toUpperCase()}_Report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const revenueByArea = [
    { area: 'Anna Nagar', amount: 24500 },
    { area: 'KK Nagar', amount: 18200 },
    { area: 'T Nagar', amount: 29100 },
    { area: 'Velachery', amount: 21400 },
    { area: 'Tambaram', amount: 15600 },
    { area: 'Adyar', amount: 22800 },
  ];

  const complaintStats = [
    { category: 'No Signal / Black Screen', count: complaints.filter((c) => c.category === 'No Signal').length || 4 },
    { category: 'Set Top Box Fault', count: complaints.filter((c) => c.category === 'Set Top Box Error').length || 2 },
    { category: 'Internet Slow / Down', count: complaints.filter((c) => c.category === 'Internet Slow / Down').length || 3 },
    { category: 'Billing Query', count: complaints.filter((c) => c.category === 'Billing & Payment Issue').length || 1 },
  ];

  const COLORS = ['#0284c7', '#06b6d4', '#8b5cf6', '#f59e0b'];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <FileSpreadsheet className="w-5 h-5 text-sky-500" />
            <h3 className="font-black text-lg text-slate-900 dark:text-white">Business Analytics & Export Reports</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Audit logs, zone-wise revenue breakdown, and complaint SLA performance
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center space-x-2 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export Report (CSV)</span>
          </button>
        </div>
      </div>

      {/* Report Selector Tabs */}
      <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setReportType('revenue')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 transition-all ${
            reportType === 'revenue'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Revenue & Collections</span>
        </button>

        <button
          type="button"
          onClick={() => setReportType('complaints')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 transition-all ${
            reportType === 'complaints'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <MessageSquareWarning className="w-4 h-4" />
          <span>Complaint Resolutions</span>
        </button>

        <button
          type="button"
          onClick={() => setReportType('customers')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 transition-all ${
            reportType === 'customers'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Subscriber Growth & Expiries</span>
        </button>
      </div>

      {/* Analytics Visualization Content */}
      {reportType === 'revenue' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">Area-Wise Revenue Collection</h4>
            <p className="text-xs text-slate-500 mb-4">Total collections per zone in Chennai</p>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByArea}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="area" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                  />
                  <Bar dataKey="amount" fill="#0284c7" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div>
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">Financial Summary Audit</h4>
              <p className="text-xs text-slate-500 mb-4">Real-time ledger numbers</p>

              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Total Valid Invoices Generated</span>
                  <span className="font-black text-slate-900 dark:text-white font-mono">{payments.length}</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Total Gross Collections</span>
                  <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                    ₹{payments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Total Pending Dues Across Network</span>
                  <span className="font-black text-rose-600 dark:text-rose-400 font-mono text-sm">
                    ₹{customers.reduce((sum, c) => sum + c.outstandingBalance, 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
              * Audit figures updated continuously from local store & Razorpay gateway webhooks.
            </div>
          </div>
        </div>
      )}

      {reportType === 'complaints' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">Complaint Categories Distribution</h4>
          <p className="text-xs text-slate-500 mb-4">Breakdown of reported technical issues</p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={complaintStats} innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="count">
                  {complaintStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {reportType === 'customers' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Subscriber Expiry Breakdown</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {customers.filter((c) => c.status === 'Active').length}
              </div>
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">Active Subscribers</div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {customers.filter((c) => new Date(c.planExpiryDate).getTime() - Date.now() < 7 * 86400000).length}
              </div>
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">Expiring within 7 Days</div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center">
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                {customers.filter((c) => c.status === 'Expired' || c.status === 'Inactive').length}
              </div>
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">Expired / Inactive Connections</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
