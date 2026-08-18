import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  Download,
  Upload,
  Edit2,
  Trash2,
  Lock,
  ArrowRightLeft,
  KeyRound,
  FileText,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Phone,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Send,
  User,
  Mail,
  MapPin,
  Tv,
  CreditCard,
  Calendar,
  Clock,
  AlertTriangle,
  X
} from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Customer, CustomerStatus } from '../../types';
import { CustomerModal } from './CustomerModal';
import { ImportCustomersModal } from './ImportCustomersModal';
import { generateInvoicePDF } from '../../services/pdfGenerator';
import {
  fetchConnectionRequestsFromSupabase,
  updateConnectionRequestInSupabase,
  deleteConnectionRequestInSupabase
} from '../../services/connectionRequestService';

interface TotalCustomersPageProps {
  initialFilter?: string;
}

export const TotalCustomersPage: React.FC<TotalCustomersPageProps> = ({ initialFilter }) => {
  const [customers, setCustomers] = useState<Customer[]>(() => Storage.getCustomers());

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArea, setSelectedArea] = useState('all');
  const [selectedPlan, setSelectedPlan] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<string>(initialFilter || 'all');
  const [sortBy, setSortBy] = useState<'name' | 'expiry' | 'balance'>('name');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Modal State
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [modalMode, setModalMode] = useState<'add' | 'edit' | 'transfer' | 'reset'>(
    initialFilter === 'add' ? 'add' : 'add'
  );
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // History & Profile Drawers
  const [activeDrawer, setActiveDrawer] = useState<'profile' | 'payment' | 'complaint' | 'sms' | null>(null);
  const [drawerCustomer, setDrawerCustomer] = useState<Customer | null>(null);
  const [smsText, setSmsText] = useState('');
  const [smsSentToast, setSmsSentToast] = useState(false);

  // Delete, Approve & Reject Confirmation Dialog States
  const [deleteTargetCustomer, setDeleteTargetCustomer] = useState<Customer | null>(null);
  const [rejectTargetCustomer, setRejectTargetCustomer] = useState<Customer | null>(null);
  const [approveTargetCustomer, setApproveTargetCustomer] = useState<Customer | null>(null);
  const [approvalToast, setApprovalToast] = useState<string | null>(null);

  useEffect(() => {
    if (initialFilter) {
      setSelectedStatus(initialFilter);
      if (initialFilter === 'Pending') {
        setCurrentPage(1);
      }
    }
  }, [initialFilter]);

  // Subscribe to storage changes & initial Supabase fetch
  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      setCustomers(Storage.getCustomers());
    });

    fetchConnectionRequestsFromSupabase().then(() => {
      setCustomers(Storage.getCustomers());
    });

    return unsub;
  }, []);

  const refreshData = () => {
    setCustomers(Storage.getCustomers());
  };

  // Open modal helper
  const handleOpenModal = (mode: 'add' | 'edit' | 'transfer' | 'reset', cust?: Customer) => {
    setModalMode(mode);
    setSelectedCustomer(cust || null);
    setIsCustomerModalOpen(true);
  };

  const handleToggleStatus = async (cust: Customer) => {
    const nextStatus: CustomerStatus = cust.status === 'Active' ? 'Inactive' : 'Active';
    await updateConnectionRequestInSupabase(cust.id, { status: nextStatus });
    refreshData();
  };

  const handlePromptApproveConnection = (cust: Customer) => {
    setApproveTargetCustomer(cust);
  };

  const handleConfirmApproveConnection = async (targetCust?: Customer) => {
    const cust = targetCust || approveTargetCustomer;
    if (!cust) return;

    // Approve customer connection and activate subscription in Storage + Supabase
    await updateConnectionRequestInSupabase(cust.id, {
      status: 'Active',
      outstandingBalance: 0,
    });

    // Add payment record for initial registration plan
    Storage.addPayment({
      customerId: cust.id,
      customerName: cust.fullName,
      stbId: cust.stbId,
      planId: cust.planId,
      planName: cust.planName,
      amount: cust.planPrice,
      paymentMethod: 'Cash (Technician)',
      paymentStatus: 'Success',
      collectedBy: 'Admin Approval & Activation',
    });

    // Notify customer
    Storage.addNotification({
      userId: cust.id,
      targetRole: 'customer',
      title: 'New Connection Approved! 🎉',
      message: `Your SR Cable Vision connection request (${cust.planName}) has been APPROVED by the Admin! Your account is now active.`,
      type: 'Renewal Approved',
      isRead: false,
    });

    // Notify admin
    Storage.addNotification({
      targetRole: 'admin',
      title: 'Connection Request Approved',
      message: `Customer ${cust.fullName} (${cust.customerId}) connection request was approved and added to active subscribers.`,
      type: 'Customer Registered',
      isRead: true,
    });

    Storage.addAuditLog('Connection Approved', `Admin approved connection request for ${cust.fullName} (${cust.customerId})`);
    
    setApproveTargetCustomer(null);
    setApprovalToast(`🎉 Connection Approved! Account for "${cust.fullName}" (${cust.customerId}) is now ACTIVE.`);
    setTimeout(() => setApprovalToast(null), 4000);
    refreshData();
  };

  const handleApproveAllPending = async () => {
    const pendingList = customers.filter((c) => c.status === 'Pending');
    if (pendingList.length === 0) return;

    for (const cust of pendingList) {
      await handleConfirmApproveConnection(cust);
    }
    setApprovalToast(`🎉 All ${pendingList.length} pending connection requests approved & activated!`);
    setTimeout(() => setApprovalToast(null), 4000);
  };

  const handlePromptRejectConnection = (cust: Customer) => {
    setRejectTargetCustomer(cust);
  };

  const handleConfirmRejectConnection = async () => {
    if (!rejectTargetCustomer) return;
    const cust = rejectTargetCustomer;

    await updateConnectionRequestInSupabase(cust.id, {
      status: 'Inactive',
    });

    Storage.addNotification({
      userId: cust.id,
      targetRole: 'customer',
      title: 'Connection Request Update',
      message: `Your new connection registration request was not approved. Please contact SR Cable Vision local office.`,
      type: 'System Alert',
      isRead: false,
    });

    Storage.addAuditLog('Connection Rejected', `Admin rejected connection request for ${cust.fullName} (${cust.customerId})`);
    setRejectTargetCustomer(null);
    refreshData();
  };

  const handleDeleteCustomer = (cust: Customer) => {
    setDeleteTargetCustomer(cust);
  };

  const handleConfirmDeleteCustomer = async () => {
    if (!deleteTargetCustomer) return;
    await deleteConnectionRequestInSupabase(deleteTargetCustomer.id);
    setDeleteTargetCustomer(null);
    refreshData();
  };

  const handleSendSms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsText || !drawerCustomer) return;
    Storage.addNotification({
      userId: drawerCustomer.id,
      targetRole: 'customer',
      title: 'SMS Alert from SR Cable Vision Admin',
      message: smsText,
      type: 'System Alert',
      isRead: false,
    });
    setSmsSentToast(true);
    setTimeout(() => {
      setSmsSentToast(false);
      setActiveDrawer(null);
      setSmsText('');
    }, 1500);
  };

  // Export Data to CSV / JSON
  const handleExportData = (type: 'csv' | 'json') => {
    const list = filteredCustomers;
    if (type === 'json') {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(list, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', 'SR_Cable_Vision_Customers.json');
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } else {
      let csv = 'Customer ID,Setup Box ID,Full Name,Mobile,Email,Area,Address,Plan Name,Price,Expiry Date,Status,Outstanding Balance\n';
      list.forEach((c) => {
        csv += `"${c.customerId}","${c.stbId}","${c.fullName}","${c.mobile}","${c.email}","${c.area}","${c.address.replace(/"/g, '""')}","${c.planName}",${c.planPrice},"${c.planExpiryDate}","${c.status}",${c.outstandingBalance}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SR_Cable_Vision_Customers_Export.csv';
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // Filter & Search Logic
  let filteredCustomers = customers.filter((c) => {
    // Search
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      c.fullName.toLowerCase().includes(term) ||
      c.customerId.toLowerCase().includes(term) ||
      c.stbId.toLowerCase().includes(term) ||
      c.mobile.includes(term) ||
      c.email.toLowerCase().includes(term);

    // Filters
    const matchesArea = selectedArea === 'all' || c.area === selectedArea;
    const matchesPlan = selectedPlan === 'all' || c.planId === selectedPlan;
    
    let matchesStatus = true;
    if (selectedStatus === 'pending_balance') {
      matchesStatus = c.outstandingBalance > 0;
    } else if (selectedStatus === 'expiring_soon') {
      const expMs = new Date(c.planExpiryDate).getTime();
      const nowMs = Date.now();
      matchesStatus = expMs > nowMs && expMs - nowMs <= 7 * 24 * 60 * 60 * 1000;
    } else if (selectedStatus !== 'all') {
      matchesStatus = c.status.toLowerCase() === selectedStatus.toLowerCase();
    }

    return matchesSearch && matchesArea && matchesPlan && matchesStatus;
  });

  // Sorting alphabetically by name or expiry/balance
  filteredCustomers.sort((a, b) => {
    if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
    if (sortBy === 'balance') return b.outstandingBalance - a.outstandingBalance;
    if (sortBy === 'expiry') return new Date(a.planExpiryDate).getTime() - new Date(b.planExpiryDate).getTime();
    return 0;
  });

  // Pagination math
  const totalPages = Math.ceil(filteredCustomers.length / pageSize) || 1;
  const paginatedCustomers = filteredCustomers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const plansList = Storage.getPlans();
  const areaList = Array.from(new Set(customers.map((c) => c.area)));
  const pendingRequestsCount = customers.filter((c) => c.status === 'Pending').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Approval Success Toast */}
      {approvalToast && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 flex items-center justify-between shadow-md animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold">{approvalToast}</p>
          </div>
          <button
            type="button"
            onClick={() => setApprovalToast(null)}
            className="p-1 rounded-lg hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending Connection Registration Requests Banner */}
      {pendingRequestsCount > 0 && (
        <div className="p-4 rounded-3xl bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {pendingRequestsCount} New Connection Registration {pendingRequestsCount === 1 ? 'Request' : 'Requests'}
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
          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedStatus('Pending');
                setCurrentPage(1);
                const firstPending = customers.find((c) => c.status === 'Pending');
                if (firstPending) {
                  handlePromptApproveConnection(firstPending);
                }
              }}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center space-x-1.5"
            >
              <span>Approve Requests</span>
              <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-bold">{pendingRequestsCount}</span>
            </button>
            {pendingRequestsCount > 1 && (
              <button
                type="button"
                onClick={handleApproveAllPending}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-1"
                title="Approve all pending connection requests at once"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve All</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-sky-500" />
            <h3 className="font-black text-lg text-slate-900 dark:text-white">Customer Subscriber Directory</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Total {filteredCustomers.length} records • Alphabetical sorting & zone filters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleOpenModal('add')}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 transition-all"
          >
            <Upload className="w-4 h-4 text-sky-500" />
            <span>Import CSV</span>
          </button>

          <div className="relative group">
            <button
              type="button"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 transition-all"
            >
              <Download className="w-4 h-4 text-emerald-500" />
              <span>Export</span>
            </button>

            <div className="absolute right-0 mt-1 w-36 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl hidden group-hover:block z-20 p-1">
              <button
                type="button"
                onClick={() => handleExportData('csv')}
                className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportData('json')}
                className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold"
              >
                Export JSON
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters Controls */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Search Input */}
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search Name, Customer ID, STB ID, Phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>

        {/* Filter Area */}
        <div>
          <select
            value={selectedArea}
            onChange={(e) => {
              setSelectedArea(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          >
            <option value="all">All Area Zones</option>
            {areaList.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        {/* Filter Plan */}
        <div>
          <select
            value={selectedPlan}
            onChange={(e) => {
              setSelectedPlan(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          >
            <option value="all">All Plans</option>
            {plansList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filter Status */}
        <div>
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending Approval ({customers.filter((c) => c.status === 'Pending').length})</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
            <option value="Expired">Expired Only</option>
            <option value="pending_balance">Outstanding Balance &gt; 0</option>
            <option value="expiring_soon">Expiring within 7 Days</option>
          </select>
        </div>
      </div>

      {/* Main Customers Table */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Customer Name & Contact</th>
                <th className="py-3.5 px-4">IDs (Customer & STB)</th>
                <th className="py-3.5 px-4">Area Zone</th>
                <th className="py-3.5 px-4">Current Subscription Plan</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Balance</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    No customers found matching search filters.
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((cust) => {
                  const isExpiring = new Date(cust.planExpiryDate).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000;
                  return (
                    <tr
                      key={cust.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td
                        className="py-3.5 px-4 font-medium cursor-pointer group/name"
                        onClick={() => {
                          setDrawerCustomer(cust);
                          setActiveDrawer('profile');
                        }}
                      >
                        <div className="font-bold text-slate-900 dark:text-white group-hover/name:text-sky-500 group-hover/name:underline flex items-center space-x-1.5">
                          <span>{cust.fullName}</span>
                          <User className="w-3 h-3 text-sky-500 opacity-0 group-hover/name:opacity-100 transition-opacity" />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-2 mt-0.5">
                          <span className="font-mono">+91 {cust.mobile}</span>
                          <span>•</span>
                          <span className="truncate max-w-[120px]">{cust.email}</span>
                        </div>
                      </td>

                      <td
                        className="py-3.5 px-4 font-mono cursor-pointer group/id"
                        onClick={() => {
                          setDrawerCustomer(cust);
                          setActiveDrawer('profile');
                        }}
                      >
                        <div className="font-bold text-sky-600 dark:text-sky-400 group-hover/id:underline">{cust.customerId}</div>
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">{cust.stbId}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                          {cust.area}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{cust.planName}</div>
                        <div className="text-[10px] text-slate-400 font-semibold">₹{cust.planPrice} / month</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`font-mono font-medium ${isExpiring ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                          {cust.planExpiryDate}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            cust.status === 'Active'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : cust.status === 'Pending'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                              : cust.status === 'Expired'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${cust.status === 'Active' ? 'bg-emerald-400' : cust.status === 'Pending' ? 'bg-amber-400 animate-ping' : 'bg-rose-400'}`} />
                          {cust.status === 'Pending' ? 'Pending Approval' : cust.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold">
                        {cust.outstandingBalance > 0 ? (
                          <span className="text-rose-600 dark:text-rose-400">₹{cust.outstandingBalance}</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400">₹0</span>
                        )}
                      </td>

                      {/* Action Menu */}
                      <td className="py-3.5 px-4 text-center">
                        {cust.status === 'Pending' ? (
                          <div className="flex items-center justify-center space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handlePromptApproveConnection(cust)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] shadow-sm flex items-center space-x-1 transition-all"
                              title="Approve and activate connection"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePromptRejectConnection(cust)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white font-extrabold text-[10px] shadow-sm flex items-center space-x-1 transition-all"
                              title="Reject request"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center space-x-1">
                            <button
                              type="button"
                              onClick={() => handleOpenModal('edit', cust)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Edit Customer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenModal('transfer', cust)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Transfer Area"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenModal('reset', cust)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Reset Password"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDrawerCustomer(cust);
                                setActiveDrawer('payment');
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Payment History"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDrawerCustomer(cust);
                                setActiveDrawer('sms');
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Send SMS/Notice"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleStatus(cust)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                cust.status === 'Active'
                                  ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                                  : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                              }`}
                              title={cust.status === 'Active' ? 'Disable Account' : 'Enable Account'}
                            >
                              {cust.status === 'Active' ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(cust)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Delete Customer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div>
            Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filteredCustomers.length)} of {filteredCustomers.length} entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 font-bold text-slate-800 dark:text-slate-200">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Customer Add/Edit Modal */}
      <CustomerModal
        isOpen={isCustomerModalOpen}
        customer={selectedCustomer}
        mode={modalMode}
        onClose={() => setIsCustomerModalOpen(false)}
        onSave={() => refreshData()}
        onDelete={handleDeleteCustomer}
      />

      {/* CSV Importer Modal */}
      <ImportCustomersModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportDone={() => refreshData()}
      />

      {/* History Drawer Overlay */}
      {activeDrawer && drawerCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full p-6 overflow-y-auto flex flex-col justify-between shadow-2xl animate-in slide-in-from-right duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                    {activeDrawer === 'profile' && 'Subscriber Profile Overview'}
                    {activeDrawer === 'payment' && 'Payment History & Invoices'}
                    {activeDrawer === 'sms' && 'Send Direct SMS / Alert Notice'}
                  </h4>
                  <p className="text-xs text-sky-600 dark:text-sky-400 font-bold mt-0.5">
                    {drawerCustomer.fullName} ({drawerCustomer.customerId})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-white"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {activeDrawer === 'profile' && (
                <div className="space-y-4">
                  {/* Top Profile Summary Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-sky-950 text-white border border-slate-800 shadow-md">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-2xl bg-sky-500/20 border border-sky-400/30 text-sky-400 font-black text-lg flex items-center justify-center shrink-0">
                        {drawerCustomer.fullName.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <h5 className="font-extrabold text-sm text-white truncate">{drawerCustomer.fullName}</h5>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            drawerCustomer.status === 'Active'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          }`}>
                            {drawerCustomer.status}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-sky-400 mt-0.5">{drawerCustomer.customerId}</p>
                        <p className="text-[11px] font-mono text-amber-400">STB: {drawerCustomer.stbId}</p>
                      </div>
                    </div>
                  </div>

                  {/* Primary Edit Customer Option Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDrawer(null);
                      handleOpenModal('edit', drawerCustomer);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-xs shadow-lg shadow-sky-500/20 flex items-center justify-center space-x-2 transition-all cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>Edit Customer Profile</span>
                  </button>

                  {/* Customer Details Sections */}
                  <div className="space-y-3 text-xs">
                    {/* Contact Info */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
                      <div className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5 border-b border-slate-200 dark:border-slate-700/60 pb-1.5">
                        <Phone className="w-3.5 h-3.5 text-sky-500" />
                        <span>Contact Information</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Mobile Number</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">+91 {drawerCustomer.mobile}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Email Address</span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate block">{drawerCustomer.email || 'N/A'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Address & Zone */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
                      <div className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5 border-b border-slate-200 dark:border-slate-700/60 pb-1.5">
                        <MapPin className="w-3.5 h-3.5 text-purple-500" />
                        <span>Installation & Zone Address</span>
                      </div>
                      <div className="text-[11px] space-y-1">
                        <div>
                          <span className="text-slate-400 text-[10px]">Area Zone: </span>
                          <strong className="text-slate-800 dark:text-slate-200">{drawerCustomer.area}</strong> ({drawerCustomer.pincode})
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px]">Address: </span>
                          <span className="text-slate-800 dark:text-slate-200">{drawerCustomer.installationAddress || drawerCustomer.address}</span>
                        </div>
                      </div>
                    </div>

                    {/* Plan & Subscription */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
                      <div className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5 border-b border-slate-200 dark:border-slate-700/60 pb-1.5">
                        <Tv className="w-3.5 h-3.5 text-amber-500" />
                        <span>Subscription Plan Details</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Connection Type</span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">{drawerCustomer.connectionType}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Active Plan</span>
                          <span className="font-bold text-sky-600 dark:text-sky-400">{drawerCustomer.planName}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Plan Price</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">₹{drawerCustomer.planPrice} / month</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Expiry Date</span>
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{drawerCustomer.planExpiryDate}</span>
                        </div>
                      </div>
                    </div>

                    {/* Balance */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Outstanding Balance</span>
                        <span className={`font-mono text-base font-black ${drawerCustomer.outstandingBalance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                          ₹{drawerCustomer.outstandingBalance}
                        </span>
                      </div>
                      {drawerCustomer.outstandingBalance > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 font-bold text-[10px]">
                          Payment Pending
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Secondary Quick Options */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDrawer(null);
                        handleOpenModal('transfer', drawerCustomer);
                      }}
                      className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 font-bold text-[11px] flex items-center justify-center space-x-1"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>Transfer Zone</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDrawer(null);
                        handleOpenModal('reset', drawerCustomer);
                      }}
                      className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold text-[11px] flex items-center justify-center space-x-1"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Reset Password</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('payment')}
                      className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] flex items-center justify-center space-x-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Payments</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('sms')}
                      className="p-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-bold text-[11px] flex items-center justify-center space-x-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Notice</span>
                    </button>
                  </div>
                </div>
              )}

              {activeDrawer === 'payment' && (
                <div className="space-y-3">
                  {Storage.getPayments()
                    .filter((p) => p.customerId === drawerCustomer.id || p.customerId === drawerCustomer.customerId)
                    .map((pay) => (
                      <div
                        key={pay.id}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{pay.invoiceNo}</div>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {pay.planName} • {pay.paymentMethod}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {new Date(pay.paidAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                            ₹{pay.amount}
                          </div>
                          <button
                            type="button"
                            onClick={() => generateInvoicePDF(pay, drawerCustomer)}
                            className="text-[10px] text-sky-600 dark:text-sky-400 font-bold hover:underline mt-1"
                          >
                            PDF Invoice ↓
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {activeDrawer === 'sms' && (
                <form onSubmit={handleSendSms} className="space-y-4">
                  {smsSentToast && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center">
                      SMS Notice sent to +91 {drawerCustomer.mobile}!
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Target Mobile
                    </label>
                    <input
                      type="text"
                      disabled
                      value={`+91 ${drawerCustomer.mobile}`}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      SMS Message Content
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={smsText}
                      onChange={(e) => setSmsText(e.target.value)}
                      placeholder="e.g. Dear Subscriber, your SR Cable Vision plan is due for renewal tomorrow. Please pay to avoid service interruption."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md"
                  >
                    Send Direct SMS Notification
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation Modal */}
      {deleteTargetCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Delete Customer Account</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Permanent Action</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTargetCustomer(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Name:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{deleteTargetCustomer.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer ID:</span>
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{deleteTargetCustomer.customerId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">STB ID:</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{deleteTargetCustomer.stbId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mobile:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">+91 {deleteTargetCustomer.mobile}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Area Zone:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{deleteTargetCustomer.area}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs leading-relaxed">
              <strong>Warning:</strong> Are you sure you want to permanently delete this customer account? All associated subscription data, payment logs, and complaint records will be deleted from the system.
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetCustomer(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCustomer}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-lg shadow-rose-600/20 flex items-center space-x-1.5 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Permanently Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Request Confirmation Modal */}
      {approveTargetCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Approve Connection Request</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Activate Subscriber Account</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApproveTargetCustomer(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Applicant Name:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{approveTargetCustomer.fullName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Customer ID:</span>
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{approveTargetCustomer.customerId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">STB ID:</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{approveTargetCustomer.stbId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Mobile Number:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">+91 {approveTargetCustomer.mobile}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Area Zone:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{approveTargetCustomer.area}</span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center font-bold">
                <span className="text-slate-600 dark:text-slate-400">Requested Package:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">{approveTargetCustomer.planName} (₹{approveTargetCustomer.planPrice})</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs leading-relaxed">
              <strong>Activation Details:</strong> Approving this request will immediately mark the subscriber status as <strong>Active</strong>, generate a setup payment receipt, and notify the customer.
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setApproveTargetCustomer(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmApproveConnection()}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/20 flex items-center space-x-1.5 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve & Activate Connection</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Request Confirmation Modal */}
      {rejectTargetCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Reject Connection Request</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">New Connection Approval</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectTargetCustomer(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Applicant Name:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{rejectTargetCustomer.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer ID:</span>
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{rejectTargetCustomer.customerId}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Are you sure you want to reject this new connection registration request?
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setRejectTargetCustomer(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectConnection}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-lg shadow-rose-600/20 transition-all"
              >
                Reject Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
