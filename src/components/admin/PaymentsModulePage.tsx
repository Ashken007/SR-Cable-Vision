import React, { useState } from 'react';
import {
  CreditCard,
  Search,
  Plus,
  Download,
  FileText,
  Key,
  DollarSign,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldAlert,
  UserCheck
} from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Payment, PaymentMethod, PaymentStatus } from '../../types';
import { generateInvoicePDF } from '../../services/pdfGenerator';

interface PaymentsModulePageProps {
  initialFilter?: string;
}

export const PaymentsModulePage: React.FC<PaymentsModulePageProps> = ({ initialFilter }) => {
  const [payments, setPayments] = useState<Payment[]>(() => Storage.getPayments());
  const [activeTab, setActiveTab] = useState<'records' | 'manual' | 'razorpay'>(
    initialFilter === 'collect' ? 'manual' : 'records'
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Manual Collection Form State
  const customers = Storage.getCustomers();
  const plans = Storage.getPlans();
  const [selectedCustId, setSelectedCustId] = useState(customers[0]?.id || '');
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0]?.id || '');
  const [manualAmount, setManualAmount] = useState<number>(plans[0]?.price || 350);
  const [manualMethod, setManualMethod] = useState<PaymentMethod>('Cash (Technician)');
  const [collectorName, setCollectorName] = useState('Technician Murugan');
  const [manualSuccessMsg, setManualSuccessMsg] = useState('');

  // Razorpay Settings State
  const rzpSettings = Storage.getRazorpaySettings();
  const [keyId, setKeyId] = useState(rzpSettings.keyId);
  const [keySecret, setKeySecret] = useState(rzpSettings.keySecret);
  const [isTestMode, setIsTestMode] = useState(rzpSettings.isTestMode);
  const [rzpSaveMsg, setRzpSaveMsg] = useState('');

  const refreshData = () => {
    setPayments(Storage.getPayments());
  };

  const handleManualPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = Storage.getCustomerById(selectedCustId) || customers[0];
    const plan = Storage.getPlanById(selectedPlanId) || plans[0];

    if (!cust || !plan) return;

    const newPayment = Storage.addPayment({
      customerId: cust.id,
      customerName: cust.fullName,
      stbId: cust.stbId,
      planId: plan.id,
      planName: plan.name,
      amount: Number(manualAmount),
      paymentMethod: manualMethod,
      paymentStatus: 'Success',
      collectedBy: collectorName,
      notes: 'Manual cash/cheque payment recorded by administrator or technician.',
    });

    setManualSuccessMsg(`Payment recorded! Invoice #${newPayment.invoiceNo} generated.`);
    refreshData();

    setTimeout(() => {
      setManualSuccessMsg('');
      setActiveTab('records');
    }, 1500);
  };

  const handleSaveRazorpaySettings = (e: React.FormEvent) => {
    e.preventDefault();
    Storage.updateRazorpaySettings({ keyId, keySecret, isTestMode });
    setRzpSaveMsg('Razorpay configuration saved successfully.');
    setTimeout(() => setRzpSaveMsg(''), 2000);
  };

  const filteredPayments = payments.filter((p) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      p.invoiceNo.toLowerCase().includes(term) ||
      p.customerName.toLowerCase().includes(term) ||
      p.stbId.toLowerCase().includes(term) ||
      p.planName.toLowerCase().includes(term) ||
      (p.razorpayPaymentId && p.razorpayPaymentId.toLowerCase().includes(term));

    const matchesStatus = selectedStatus === 'all' || p.paymentStatus.toLowerCase() === selectedStatus.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header & Tab Controls */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <CreditCard className="w-5 h-5 text-emerald-500" />
            <h3 className="font-black text-lg text-slate-900 dark:text-white">Revenue & Billing Payments</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Razorpay gateway integration, manual cash collections, and tax invoice generation
          </p>
        </div>

        <div className="flex items-center space-x-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('records')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'records'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Payment Logs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'manual'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            + Manual Collection
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('razorpay')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'razorpay'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Razorpay Keys
          </button>
        </div>
      </div>

      {/* TAB 1: PAYMENT RECORDS & INVOICE SEARCH */}
      {activeTab === 'records' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search Invoice No, Customer Name, STB ID, Razorpay ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Invoice No</th>
                    <th className="py-3.5 px-4">Subscriber</th>
                    <th className="py-3.5 px-4">Subscription Plan</th>
                    <th className="py-3.5 px-4">Method & Trans ID</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                    <th className="py-3.5 px-4 text-center">Download PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No payment records found.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-sky-600 dark:text-sky-400">
                          {pay.invoiceNo}
                        </td>
                        <td className="py-3.5 px-4 font-medium">
                          <div className="font-bold text-slate-900 dark:text-white">{pay.customerName}</div>
                          <div className="text-[10px] text-amber-500 font-mono">{pay.stbId}</div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                          {pay.planName}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800 dark:text-slate-200">{pay.paymentMethod}</div>
                          <div className="text-[10px] text-slate-400 font-mono truncate max-w-[120px]">
                            {pay.razorpayPaymentId || pay.collectedBy || 'Direct'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                          {new Date(pay.paidAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                              pay.paymentStatus === 'Success'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                            }`}
                          >
                            {pay.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                          ₹{pay.amount}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              const cust = Storage.getCustomerById(pay.customerId);
                              generateInvoicePDF(pay, cust);
                            }}
                            className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-500 hover:text-white text-slate-600 dark:text-slate-300 transition-colors inline-flex items-center space-x-1 font-bold text-[11px]"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Invoice</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MANUAL COLLECTION FORM (TECHNICIAN FIELD CASH) */}
      {activeTab === 'manual' && (
        <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h4 className="font-extrabold text-base text-slate-900 dark:text-white mb-1">
            Record Manual Collection (Technician / Field Cash)
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            Enter cash or cheque collections brought by technicians to generate instant Tax Invoice
          </p>

          {manualSuccessMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center">
              {manualSuccessMsg}
            </div>
          )}

          <form onSubmit={handleManualPaymentSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Select Customer Subscriber *
              </label>
              <select
                value={selectedCustId}
                onChange={(e) => {
                  setSelectedCustId(e.target.value);
                  const cust = Storage.getCustomerById(e.target.value);
                  if (cust) {
                    setSelectedPlanId(cust.planId);
                    setManualAmount(cust.planPrice);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.customerId}) - {c.area} - STB: {c.stbId}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Subscription Plan *
                </label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => {
                    setSelectedPlanId(e.target.value);
                    const plan = Storage.getPlanById(e.target.value);
                    if (plan) setManualAmount(plan.price);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.price})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Amount Collected (₹) *
                </label>
                <input
                  type="number"
                  required
                  value={manualAmount}
                  onChange={(e) => setManualAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Payment Mode
                </label>
                <select
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="Cash (Technician)">Cash Collected by Technician</option>
                  <option value="UPI">UPI Direct Transfer</option>
                  <option value="Cheque">Cheque Deposit</option>
                  <option value="Card">Card Swipe Terminal</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Collected By (Technician Name)
                </label>
                <input
                  type="text"
                  required
                  value={collectorName}
                  onChange={(e) => setCollectorName(e.target.value)}
                  placeholder="e.g. Technician Selvam"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md mt-4"
            >
              Record Payment & Generate Tax Invoice PDF
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: RAZORPAY GATEWAY KEYS CONFIGURATION */}
      {activeTab === 'razorpay' && (
        <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-3 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20">
              <Key className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">Razorpay Payment Gateway Config</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Environment keys & mode toggles</p>
            </div>
          </div>

          {rzpSaveMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center">
              {rzpSaveMsg}
            </div>
          )}

          <form onSubmit={handleSaveRazorpaySettings} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Razorpay Key ID
              </label>
              <input
                type="text"
                required
                value={keyId}
                onChange={(e) => setKeyId(e.target.value)}
                placeholder="rzp_test_..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Razorpay Key Secret
              </label>
              <input
                type="password"
                required
                value={keySecret}
                onChange={(e) => setKeySecret(e.target.value)}
                placeholder="••••••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <span className="font-bold text-xs text-slate-900 dark:text-white block">Test Sandbox Mode</span>
                <span className="text-[10px] text-slate-500">Enable Razorpay Test Mode transactions</span>
              </div>
              <input
                type="checkbox"
                checked={isTestMode}
                onChange={(e) => setIsTestMode(e.target.checked)}
                className="w-5 h-5 rounded text-sky-500 focus:ring-sky-500 cursor-pointer"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-md"
            >
              Save Gateway Configuration
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
