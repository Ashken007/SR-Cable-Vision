import React, { useState } from 'react';
import { X, CreditCard, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Customer } from '../../types';
import { openRazorpayCheckout } from '../../services/razorpay';
import { generateInvoicePDF } from '../../services/pdfGenerator';

interface PayBillModalProps {
  isOpen: boolean;
  customer: Customer;
  onClose: () => void;
  onPaymentSuccess: () => void;
}

export const PayBillModal: React.FC<PayBillModalProps> = ({
  isOpen,
  customer,
  onClose,
  onPaymentSuccess,
}) => {
  const plans = Storage.getPlans();
  const currentPlan = Storage.getPlanById(customer.planId) || plans[0];

  const [selectedPlanId, setSelectedPlanId] = useState(customer.planId || plans[0]?.id || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successPayment, setSuccessPayment] = useState<any | null>(null);

  if (!isOpen) return null;

  const chosenPlan = Storage.getPlanById(selectedPlanId) || currentPlan;

  const handlePayNow = () => {
    setIsProcessing(true);

    openRazorpayCheckout({
      amount: chosenPlan.price,
      planId: chosenPlan.id,
      planName: chosenPlan.name,
      customerId: customer.id,
      customerName: customer.fullName,
      customerEmail: customer.email,
      customerPhone: customer.mobile,
      prefill: {
        name: customer.fullName,
        email: customer.email,
        contact: customer.mobile,
      },
      onSuccess: (rsp) => {
        setIsProcessing(false);

        // Record successful payment after server verification
        const paymentRecord = Storage.addPayment({
          customerId: customer.id,
          customerName: customer.fullName,
          stbId: customer.stbId,
          planId: chosenPlan.id,
          planName: chosenPlan.name,
          amount: chosenPlan.price,
          paymentMethod: 'Razorpay Online',
          paymentStatus: 'Success',
          razorpayPaymentId: rsp.razorpay_payment_id,
          razorpayOrderId: rsp.razorpay_order_id,
          razorpaySignature: rsp.razorpay_signature,
          notes: `Online renewal for ${chosenPlan.name}`,
        });

        // Update customer expiry date and plan
        const expDate = new Date();
        expDate.setMonth(expDate.getMonth() + chosenPlan.validityMonths);

        Storage.updateCustomer(customer.id, {
          planId: chosenPlan.id,
          planName: chosenPlan.name,
          planPrice: chosenPlan.price,
          planExpiryDate: expDate.toISOString().split('T')[0],
          status: 'Active',
          outstandingBalance: 0,
        });

        setSuccessPayment(paymentRecord);
        onPaymentSuccess();
      },
      onFailure: (err) => {
        setIsProcessing(false);
        alert(`Payment Error: ${err.message}`);
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        <div className="bg-slate-900 px-6 py-5 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Online Subscription Renewal</h3>
              <p className="text-xs text-slate-400">SR Cable Vision Secure Gateway</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {successPayment ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-emerald-500 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h4 className="font-black text-lg text-slate-900 dark:text-white">Payment Successful!</h4>
                <p className="text-xs text-slate-500 mt-1">Invoice #{successPayment.invoiceNo}</p>
                <p className="text-xs font-bold text-sky-600 dark:text-sky-400 mt-1">
                  Plan extended to {customer.planExpiryDate}
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => generateInvoicePDF(successPayment, customer)}
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md"
                >
                  Download PDF Tax Invoice
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-xs text-slate-700 dark:text-slate-300"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subscriber Name:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{customer.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">STB ID:</span>
                  <span className="font-mono font-bold text-amber-500">{customer.stbId}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Select Pack for Renewal / Upgrade
                </label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{p.price} / {p.validityMonths} Month(s)
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Total Payable Amount:</span>
                  <span className="font-black text-xl text-sky-600 dark:text-sky-400 font-mono">
                    ₹{chosenPlan.price}
                  </span>
                </div>
                <div className="flex items-center space-x-1 text-[10px] text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>256-bit SSL Encrypted via Razorpay Gateway</span>
                </div>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handlePayNow}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center space-x-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>{isProcessing ? 'Connecting to Razorpay...' : 'Pay ₹' + chosenPlan.price + ' via Razorpay'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
