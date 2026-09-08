import React, { useState, useEffect } from 'react';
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
  const [activeTab, setActiveTab] = useState<'records' | 'manual' | 'gateway'>(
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

  const refreshData = () => {
    setPayments(Storage.getPayments());
  };

  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      refreshData();
    });
    return unsub;
  }, []);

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

  const filteredPayments = payments.filter((p) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      p.invoiceNo.toLowerCase().includes(term) ||
      p.customerName.toLowerCase().includes(term) ||
      p.stbId.toLowerCase().includes(term) ||
      p.planName.toLowerCase().includes(term) ||
      (p.transactionRef && p.transactionRef.toLowerCase().includes(term));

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
            Manual cash collections, billing records, and tax invoice generation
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
            onClick={() => setActiveTab('gateway')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'gateway'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Gateway Status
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
                placeholder="Search Invoice No, Customer Name, STB ID, Transaction Ref..."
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
                            {pay.transactionRef || pay.collectedBy || 'Direct'}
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

      {/* TAB 3: GATEWAY STATUS */}
      {activeTab === 'gateway' && (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center space-x-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="p-3 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">CCAvenue Payment Gateway</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Server-Side Encrypted Payment Architecture (AES-128-CBC)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 block text-[11px] mb-1">Gateway Engine</span>
              <span className="font-extrabold text-slate-900 dark:text-white text-sm">CCAvenue India</span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 block text-[11px] mb-1">Security Standard</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm flex items-center space-x-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>AES-128 + MD5</span>
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 block text-[11px] mb-1">Currency / Region</span>
              <span className="font-extrabold text-slate-900 dark:text-white text-sm">INR (India)</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs space-y-3">
            <h5 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
              Integration Endpoints (Configured in CCAvenue Merchant Portal)
            </h5>
            <div className="space-y-2 font-mono text-[11px]">
              <div className="flex flex-col sm:flex-row sm:justify-between py-1.5 border-b border-slate-200 dark:border-slate-700/60">
                <span className="text-slate-500 font-sans font-medium">Initiation Endpoint:</span>
                <span className="text-sky-600 dark:text-sky-400">/api/ccavenue/initiate-payment</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between py-1.5 border-b border-slate-200 dark:border-slate-700/60">
                <span className="text-slate-500 font-sans font-medium">Redirect / Return URL:</span>
                <span className="text-emerald-600 dark:text-emerald-400">/api/ccavenue/handle-response</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between py-1.5">
                <span className="text-slate-500 font-sans font-medium">Dynamic Event Webhook (S2S):</span>
                <span className="text-amber-600 dark:text-amber-400">/api/ccavenue/webhook</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-xs text-slate-600 dark:text-slate-300 space-y-2">
            <p className="font-bold text-sky-700 dark:text-sky-400">Server Environment Configuration:</p>
            <p className="text-[11px] leading-relaxed">
              In your Vercel or hosting dashboard, ensure the following environment variables are set from your CCAvenue Merchant Portal (under Settings &gt; API Keys):
            </p>
            <div className="p-2.5 rounded-xl bg-white/70 dark:bg-slate-950/70 font-mono text-[11px] text-slate-800 dark:text-slate-200 space-y-1">
              <div>CCAVENUE_MERCHANT_ID=******</div>
              <div>CCAVENUE_ACCESS_CODE=******</div>
              <div>CCAVENUE_WORKING_KEY=******</div>
              <div>CCAVENUE_MODE=production</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
