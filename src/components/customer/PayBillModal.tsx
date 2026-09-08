import React, { useState } from 'react';
import { X, CreditCard, ShieldCheck, Loader2, AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Customer } from '../../types';
import { ChannelLogoGrid } from '../common/ChannelLogoGrid';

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
  const [errorMessage, setErrorMessage] = useState('');
  const [configNotice, setConfigNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const chosenPlan = Storage.getPlanById(selectedPlanId) || currentPlan;

  const handleCCAvenuePay = async () => {
    setIsProcessing(true);
    setErrorMessage('');
    setConfigNotice(null);

    try {
      const response = await fetch('/api/ccavenue/initiate-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerId: customer.customerId || customer.id,
          planId: chosenPlan.id,
          billingDetails: {
            fullName: customer.fullName,
            mobile: customer.mobile,
            email: customer.email,
            address: customer.address,
            city: customer.area,
            pincode: customer.pincode,
            stbId: customer.stbId,
          },
        }),
      });

      // Safely parse response, guarding against non-JSON error pages (like Vercel 404/500 HTML)
      const contentType = response.headers.get('content-type') || '';
      let data: any;

      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const textResponse = await response.text();
        console.error('[CCAvenue Pay Error - Non-JSON response]:', response.status, textResponse);
        if (response.status === 404) {
          throw new Error(
            'Payment API endpoint not found (HTTP 404). Please verify that Vercel has the serverless API routes deployed.'
          );
        } else if (response.status === 500) {
          const detail = textResponse ? textResponse.replace(/<[^>]*>/g, '').trim().slice(0, 120) : '';
          throw new Error(
            detail
              ? `Payment server returned HTTP 500: ${detail}`
              : 'Payment server returned HTTP 500. Please verify CCAvenue environment variables in Vercel Project Settings.'
          );
        } else {
          throw new Error(
            `Payment server returned HTTP ${response.status}. Please verify server configuration.`
          );
        }
      }

      if (!response.ok || !data.success) {
        if (data.requiresConfig) {
          setConfigNotice(
            'CCAvenue Merchant Credentials Pending: Please configure CCAVENUE_MERCHANT_ID, CCAVENUE_ACCESS_CODE, and CCAVENUE_WORKING_KEY in your server environment variables to go live.'
          );
        } else {
          setErrorMessage(data.error || 'Failed to initiate CCAvenue payment session.');
        }
        setIsProcessing(false);
        return;
      }

      // If CCAvenue returned encrypted payload and payment URL, submit standard form
      if (data.encRequest && data.accessCode && data.paymentUrl) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.paymentUrl;
        form.style.display = 'none';

        const encInput = document.createElement('input');
        encInput.type = 'hidden';
        encInput.name = 'encRequest';
        encInput.value = data.encRequest;
        form.appendChild(encInput);

        const accessInput = document.createElement('input');
        accessInput.type = 'hidden';
        accessInput.name = 'access_code';
        accessInput.value = data.accessCode;
        form.appendChild(accessInput);

        document.body.appendChild(form);
        form.submit();
      } else {
        setErrorMessage('Invalid response from payment server. Missing transaction token.');
        setIsProcessing(false);
      }
    } catch (err: any) {
      console.error('[CCAvenue Pay Error]:', err);
      setErrorMessage(err?.message || 'Network error while contacting payment gateway.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        <div className="bg-slate-900 px-6 py-4 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Online Subscription Renewal</h3>
              <p className="text-xs text-slate-400">CCAvenue Secure Payment Gateway Checkout</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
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
              disabled={isProcessing}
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
              <div>
                <span className="font-semibold text-slate-700 dark:text-slate-300 block">Total Payable Amount:</span>
                <span className="text-[11px] text-slate-500">Official verified catalog price (INR)</span>
              </div>
              <span className="font-black text-2xl text-sky-600 dark:text-sky-400 font-mono">
                ₹{chosenPlan.price}
              </span>
            </div>
          </div>

          {/* DYNAMIC CHANNEL LOGO LINEUP FOR SELECTED PLAN */}
          {chosenPlan.channels && chosenPlan.channels.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <ChannelLogoGrid
                channels={chosenPlan.channels}
                planName={chosenPlan.name}
                maxPreview={12}
                showSearch={true}
              />
            </div>
          )}

          {/* Features list */}
          {chosenPlan.features && chosenPlan.features.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
              <span className="font-bold text-slate-700 dark:text-slate-300 block text-[11px] uppercase tracking-wider">
                Plan Highlights
              </span>
              <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                {chosenPlan.features.map((f, i) => (
                  <li key={i} className="flex items-center space-x-1.5 text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Configuration Notice */}
          {configNotice && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs space-y-2">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <p className="leading-relaxed">{configNotice}</p>
              </div>
              <div className="bg-white/60 dark:bg-slate-900/60 p-2.5 rounded-xl border border-amber-500/20 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                Required keys: CCAVENUE_MERCHANT_ID, CCAVENUE_ACCESS_CODE, CCAVENUE_WORKING_KEY
              </div>
            </div>
          )}

          {/* Security Guarantee */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Lock className="w-3.5 h-3.5 text-emerald-500" />
              <span>AES-128 Encrypted Payment</span>
            </div>
            <span className="font-semibold text-slate-600 dark:text-slate-300">Powered by CCAvenue</span>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleCCAvenuePay}
              disabled={isProcessing}
              className="w-full py-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-lg shadow-sky-600/25 flex items-center justify-center space-x-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Redirecting to CCAvenue Secure Gateway...</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Pay ₹{chosenPlan.price} via CCAvenue</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 font-extrabold text-xs transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


