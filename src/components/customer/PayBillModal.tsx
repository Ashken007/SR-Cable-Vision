import React, { useState } from 'react';
import { X, CreditCard, Clock, Tv } from 'lucide-react';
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
}) => {
  const plans = Storage.getPlans();
  const currentPlan = Storage.getPlanById(customer.planId) || plans[0];

  const [selectedPlanId, setSelectedPlanId] = useState(customer.planId || plans[0]?.id || '');

  if (!isOpen) return null;

  const chosenPlan = Storage.getPlanById(selectedPlanId) || currentPlan;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        <div className="bg-slate-900 px-6 py-4 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Online Subscription Renewal</h3>
              <p className="text-xs text-slate-400">SR Cable Vision Bill Payment & Plan Upgrade</p>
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
                <span className="text-[11px] text-slate-500">Includes all regional channels & taxes</span>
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

          {/* Placeholder Message */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-start space-x-3 text-xs">
            <Clock className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-sm mb-1">Payment Gateway Integration Pending</p>
              <p className="text-slate-600 dark:text-slate-400 text-xs">
                Online payment processing is currently under maintenance. Please contact your local cable technician or office to pay by cash/UPI.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

