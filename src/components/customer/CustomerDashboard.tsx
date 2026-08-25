import React, { useState, useEffect } from 'react';
import {
  Tv,
  Wifi,
  Clock,
  CreditCard,
  Download,
  MessageSquareWarning,
  Plus,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  FileText,
  Save,
  ChevronRight
} from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Customer, Payment, Complaint } from '../../types';
import { PayBillModal } from './PayBillModal';
import { RaiseComplaintModal } from './RaiseComplaintModal';
import { generateInvoicePDF } from '../../services/pdfGenerator';
import { ChannelLogoGrid } from '../common/ChannelLogoGrid';
import { updateConnectionRequestInSupabase } from '../../services/connectionRequestService';

interface CustomerDashboardProps {
  customer: Customer;
  onRefreshCustomer: () => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  customer,
  onRefreshCustomer,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'payments' | 'complaints' | 'profile'>('overview');

  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [isComplaintModalOpen, setIsComplaintModalOpen] = useState(false);

  // Profile Edit State
  const [email, setEmail] = useState(customer.email || '');
  const [address, setAddress] = useState(customer.address || '');
  const [password, setPassword] = useState('');
  const [profileSaveToast, setProfileSaveToast] = useState('');

  const [payments, setPayments] = useState<Payment[]>(() =>
    Storage.getPayments().filter(
      (p) => p.customerId === customer.id || p.customerId === customer.customerId
    )
  );

  const [complaints, setComplaints] = useState<Complaint[]>(() =>
    Storage.getComplaints().filter((c) => c.customerId === customer.id || c.customerId === customer.customerId)
  );

  const refreshDashboardData = () => {
    setPayments(
      Storage.getPayments().filter(
        (p) => p.customerId === customer.id || p.customerId === customer.customerId
      )
    );
    setComplaints(
      Storage.getComplaints().filter((c) => c.customerId === customer.id || c.customerId === customer.customerId)
    );
    onRefreshCustomer();
  };

  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      refreshDashboardData();
    });
    return unsub;
  }, [customer.id, customer.customerId]);

  const currentPlan = Storage.getPlanById(customer.planId) || Storage.getPlans().find((p) => p.name === customer.planName);

  // Calculate Expiry Countdown & Progress Bar
  const nowMs = Date.now();
  const expMs = new Date(customer.planExpiryDate).getTime();
  const startMs = customer.planStartDate ? new Date(customer.planStartDate).getTime() : nowMs - 20 * 86400000;

  const totalDurationMs = Math.max(expMs - startMs, 1);
  const remainingMs = Math.max(expMs - nowMs, 0);

  const daysRemaining = Math.ceil(remainingMs / (1000 * 60 * 60 * 24));
  const progressPercent = Math.min(100, Math.max(0, Math.round((remainingMs / totalDurationMs) * 100)));

  const isExpired = remainingMs <= 0 || customer.status === 'Expired';
  const isExpiringSoon = daysRemaining <= 7 && !isExpired;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const updates: Partial<Customer> = {
      email,
      address,
      ...(password ? { password } : {}),
    };
    await updateConnectionRequestInSupabase(customer.id, updates);
    setProfileSaveToast('Profile details updated successfully.');
    setTimeout(() => setProfileSaveToast(''), 2000);
    onRefreshCustomer();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Subscriber Welcome Banner */}
      <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-slate-900 via-sky-950 to-blue-950 border border-slate-800 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-[11px] font-bold mb-2">
            <Tv className="w-3.5 h-3.5 text-sky-400" />
            <span>STB ID: {customer.stbId} • Zone: {customer.area}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">Welcome, {customer.fullName}</h2>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            SR Cable Vision Subscriber Self-Service Portal
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setIsPayModalOpen(true)}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center space-x-2 transition-all"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay Bill Online</span>
          </button>

          <button
            type="button"
            onClick={() => setIsComplaintModalOpen(true)}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl sm:rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center justify-center space-x-2 transition-all"
          >
            <MessageSquareWarning className="w-4 h-4 text-rose-400" />
            <span>Raise Ticket</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 transition-all shrink-0 ${
            activeTab === 'overview'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Tv className="w-4 h-4" />
          <span>Subscription Plan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 transition-all shrink-0 ${
            activeTab === 'payments'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Payment Receipts ({payments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('complaints')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 transition-all shrink-0 ${
            activeTab === 'complaints'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <MessageSquareWarning className="w-4 h-4" />
          <span>My Complaints ({complaints.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-2 transition-all shrink-0 ${
            activeTab === 'profile'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Account Settings</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & ACTIVE PLAN CARD WITH COUNTDOWN TIMER */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Plan Card */}
          <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  {customer.connectionType}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                    customer.status === 'Active'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5" />
                  {customer.status}
                </span>
              </div>

              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                {customer.planName}
              </h3>

              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-3xl font-black text-sky-600 dark:text-sky-400">₹{customer.planPrice}</span>
                <span className="text-xs text-slate-400 font-bold">/ month</span>
              </div>

              {/* Countdown & Expiry Progress Bar */}
              <div className="mt-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-sky-500" />
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {isExpired
                        ? 'Plan Has Expired'
                        : `${daysRemaining} Days Remaining in Current Cycle`}
                    </span>
                  </div>
                  <span className="font-mono text-slate-500 font-bold">Expires: {customer.planExpiryDate}</span>
                </div>

                <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 rounded-full ${
                      isExpired
                        ? 'bg-rose-500'
                        : isExpiringSoon
                        ? 'bg-amber-500'
                        : 'bg-gradient-to-r from-sky-500 to-emerald-500'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3 justify-between items-center">
              <div className="text-xs text-slate-500">
                Connection Setup Box ID: <strong className="font-mono text-amber-500">{customer.stbId}</strong>
              </div>
              <button
                type="button"
                onClick={() => setIsPayModalOpen(true)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md shadow-emerald-500/20"
              >
                Renew / Upgrade Pack
              </button>
            </div>
          </div>

          {/* Quick Account Summary Sidebar */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-3">Subscriber Snapshot</h4>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex justify-between">
                  <span className="text-slate-500">Customer ID:</span>
                  <span className="font-mono font-bold text-sky-600">{customer.customerId}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex justify-between">
                  <span className="text-slate-500">Mobile Phone:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">+91 {customer.mobile}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex justify-between">
                  <span className="text-slate-500">Area Zone:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{customer.area}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex justify-between">
                  <span className="text-slate-500">Outstanding Due:</span>
                  <span className="font-mono font-bold text-emerald-600">₹{customer.outstandingBalance}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsComplaintModalOpen(true)}
              className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-500/20 flex items-center justify-center space-x-1.5"
            >
              <MessageSquareWarning className="w-4 h-4" />
              <span>Report Signal Outage</span>
            </button>
          </div>

          {/* Active Subscribed Channel Lineup with Official SCV Logos */}
          {currentPlan?.channels && currentPlan.channels.length > 0 && (
            <div className="lg:col-span-3 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center space-x-2">
                    <Tv className="w-4 h-4 text-sky-500" />
                    <span>Included Channel Lineup ({currentPlan.channels.length} Channels)</span>
                  </h4>
                  <p className="text-xs text-slate-500">Official SCV digital broadcast channels & numbers included in {currentPlan.name}</p>
                </div>
                <span className="self-start sm:self-auto px-3 py-1 rounded-full text-xs font-extrabold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  {currentPlan.category || 'SCV Package'}
                </span>
              </div>

              <ChannelLogoGrid
                channels={currentPlan.channels}
                planName={currentPlan.name}
                maxPreview={24}
                showSearch={true}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PAYMENT HISTORY & DOWNLOAD TAX INVOICES */}
      {activeTab === 'payments' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h4 className="font-extrabold text-base text-slate-900 dark:text-white">Payment Receipts & Tax Invoices</h4>

          {payments.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No online payments recorded yet for this subscriber.
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-sky-600 dark:text-sky-400">{p.invoiceNo}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        {p.paymentStatus}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white mt-1">{p.planName}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Mode: {p.paymentMethod} • Date: {new Date(p.paidAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center space-x-4 self-end sm:self-center">
                    <span className="font-black text-lg text-emerald-600 dark:text-emerald-400 font-mono">
                      ₹{p.amount}
                    </span>
                    <button
                      type="button"
                      onClick={() => generateInvoicePDF(p, customer)}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMPLAINT TICKETS TRACKER */}
      {activeTab === 'complaints' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-base text-slate-900 dark:text-white">Service Complaint Tickets</h4>
            <button
              type="button"
              onClick={() => setIsComplaintModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Raise Ticket</span>
            </button>
          </div>

          {complaints.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No complaint tickets raised. Your connection is running smoothly!
            </div>
          ) : (
            <div className="space-y-4">
              {complaints.map((cmp) => (
                <div
                  key={cmp.id}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">{cmp.ticketNo}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                        {cmp.status}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Created: {new Date(cmp.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h5 className="font-bold text-sm text-slate-900 dark:text-white">{cmp.subject}</h5>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">"{cmp.description}"</p>

                  {cmp.adminReply && (
                    <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs space-y-1">
                      <span className="font-bold text-sky-600 dark:text-sky-400 block">Admin Response:</span>
                      <p className="text-slate-700 dark:text-slate-200">{cmp.adminReply}</p>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Assigned Field Technician: <strong>{cmp.assignedTechnician || 'Dispatch pending'}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ACCOUNT PROFILE SETTINGS */}
      {activeTab === 'profile' && (
        <div className="max-w-lg mx-auto p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h4 className="font-extrabold text-base text-slate-900 dark:text-white">Subscriber Account Settings</h4>

          {profileSaveToast && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center">
              {profileSaveToast}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Installation Address</label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Change Password (Optional)
              </label>
              <input
                type="password"
                placeholder="Leave blank to keep existing password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-md flex items-center justify-center space-x-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Update Profile Info</span>
            </button>
          </form>
        </div>
      )}

      {/* Pay Bill Modal */}
      <PayBillModal
        isOpen={isPayModalOpen}
        customer={customer}
        onClose={() => setIsPayModalOpen(false)}
        onPaymentSuccess={() => onRefreshCustomer()}
      />

      {/* Raise Complaint Modal */}
      <RaiseComplaintModal
        isOpen={isComplaintModalOpen}
        customer={customer}
        onClose={() => setIsComplaintModalOpen(false)}
        onComplaintRaised={() => onRefreshCustomer()}
      />
    </div>
  );
};
