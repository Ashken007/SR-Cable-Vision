import React, { useState, useEffect } from 'react';
import { Tv, Plus, Edit2, Trash2, CheckCircle2, XCircle, Wifi, ShieldCheck, Zap, AlertTriangle, X, Eye, Image as ImageIcon } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Plan } from '../../types';
import { PlanModal } from './PlanModal';
import { ChannelLogoBadge } from '../common/ChannelLogoBadge';
import { ChannelLogoGrid } from '../common/ChannelLogoGrid';

const CATEGORIES = ['All', 'Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada', 'FTA', 'Combo', 'Broadband'] as const;

export const PlansManagementPage: React.FC = () => {
  const [plans, setPlans] = useState<Plan[]>(() => Storage.getPlans());
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [viewChannelsPlan, setViewChannelsPlan] = useState<Plan | null>(null);
  const [deleteTargetPlan, setDeleteTargetPlan] = useState<Plan | null>(null);

  const refreshData = () => {
    setPlans(Storage.getPlans());
  };

  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      refreshData();
    });
    return unsub;
  }, []);

  const handleToggleStatus = (plan: Plan) => {
    const newStatus = plan.status === 'Active' ? 'Disabled' : 'Active';
    Storage.updatePlan(plan.id, { status: newStatus });
    refreshData();
  };

  const handleDeletePlan = (plan: Plan) => {
    setDeleteTargetPlan(plan);
  };

  const handleConfirmDeletePlan = () => {
    if (!deleteTargetPlan) return;
    Storage.deletePlan(deleteTargetPlan.id);
    setDeleteTargetPlan(null);
    refreshData();
  };

  const filteredPlans = selectedCategory === 'All'
    ? plans
    : plans.filter((p) => (p.category || '').toLowerCase() === selectedCategory.toLowerCase());

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header Bar */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Tv className="w-5 h-5 text-sky-500" />
            <h3 className="font-black text-lg text-slate-900 dark:text-white">SCV Cable & Broadband Packages Catalog</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage packages, pricing, validity, categories, and official channel lineups
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedPlan(null);
            setIsModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-500/20 flex items-center space-x-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Plan</span>
        </button>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              selectedCategory === cat
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {cat} {cat !== 'All' && `(${plans.filter((p) => (p.category || '').toLowerCase() === cat.toLowerCase()).length})`}
          </button>
        ))}
      </div>

      {/* Grid of Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPlans.map((plan) => (
          <div
            key={plan.id}
            className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border transition-all shadow-sm flex flex-col justify-between relative overflow-hidden ${
              plan.status === 'Active'
                ? 'border-slate-200 dark:border-slate-800 hover:border-sky-500/50'
                : 'border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50/50 dark:bg-slate-950/50'
            }`}
          >
            <div>
              {/* Popular Badge */}
              {plan.popular && (
                <div className="absolute top-0 right-0 bg-gradient-to-l from-sky-500 to-blue-600 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-xl shadow-xs">
                  Popular Choice
                </div>
              )}

              <div className="flex items-center justify-between text-xs font-bold text-sky-600 dark:text-sky-400 mb-1">
                <div className="flex items-center space-x-1.5">
                  {plan.connectionType === 'Cable TV' && <Tv className="w-4 h-4" />}
                  {plan.connectionType === 'High-Speed Broadband' && <Wifi className="w-4 h-4" />}
                  {plan.connectionType === 'Combo (Cable + Broadband)' && <ShieldCheck className="w-4 h-4" />}
                  <span>{plan.connectionType}</span>
                </div>
                {plan.category && (
                  <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-extrabold border border-sky-500/20">
                    {plan.category}
                  </span>
                )}
              </div>

              <h4 className="font-extrabold text-lg text-slate-900 dark:text-white leading-tight">
                {plan.name}
              </h4>

              <div className="my-3 flex items-baseline space-x-1">
                <span className="text-2xl font-black text-slate-900 dark:text-white">₹{plan.price}</span>
                <span className="text-xs text-slate-500 font-semibold">/{plan.validityMonths} month(s)</span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-2 leading-relaxed">
                {plan.description}
              </p>

              {/* Speed / Channels tag */}
              {plan.internetSpeed && (
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs mb-3 flex items-center space-x-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Internet Speed: {plan.internetSpeed}</span>
                </div>
              )}

              {/* Channel Lineup Thumbnails Preview */}
              {plan.channels && plan.channels.length > 0 ? (
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Channels ({plan.channels.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewChannelsPlan(plan)}
                      className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline flex items-center space-x-0.5"
                    >
                      <Eye className="w-3 h-3 mr-0.5" />
                      <span>View All</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {plan.channels.slice(0, 5).map((ch, idx) => (
                      <ChannelLogoBadge key={idx} channel={ch} size="sm" showLcn={false} />
                    ))}
                    {plan.channels.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setViewChannelsPlan(plan)}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-extrabold text-slate-500 hover:text-sky-500"
                      >
                        +{plan.channels.length - 5} more
                      </button>
                    )}
                  </div>
                </div>
              ) : plan.channelList && plan.channelList.length > 0 ? (
                <div className="mb-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Featured Channels ({plan.channelList.length}+)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {plan.channelList.slice(0, 5).map((ch, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Bottom Controls */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleToggleStatus(plan)}
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                  plan.status === 'Active'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                }`}
              >
                {plan.status === 'Active' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                <span>{plan.status}</span>
              </button>

              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan(plan);
                    setIsModalOpen(true);
                  }}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                  title="Edit Plan"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePlan(plan)}
                  className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors"
                  title="Delete Plan"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <PlanModal
        isOpen={isModalOpen}
        plan={selectedPlan}
        onClose={() => setIsModalOpen(false)}
        onSave={() => refreshData()}
      />

      {/* View Full Channels Modal */}
      {viewChannelsPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {viewChannelsPlan.name} — Channel Lineup
                </h3>
                <p className="text-xs text-slate-500">
                  {viewChannelsPlan.channels?.length || 0} Broadcast Channels • Category: {viewChannelsPlan.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewChannelsPlan(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewChannelsPlan.channels && viewChannelsPlan.channels.length > 0 ? (
              <ChannelLogoGrid
                channels={viewChannelsPlan.channels}
                planName={viewChannelsPlan.name}
                maxPreview={100}
                showSearch={true}
              />
            ) : (
              <p className="text-xs text-slate-400 py-6 text-center">No channels defined in this package.</p>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewChannelsPlan(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Plan Confirmation Modal */}
      {deleteTargetPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Delete Subscription Package</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Remove from catalog</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTargetPlan(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Plan Name:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{deleteTargetPlan.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Monthly Price:</span>
                <span className="font-extrabold text-sky-600 dark:text-sky-400">₹{deleteTargetPlan.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Service Category:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{deleteTargetPlan.category}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Are you sure you want to delete this subscription plan? Existing customers subscribed to this plan will remain intact, but new subscribers will no longer be able to select it.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetPlan(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePlan}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-lg shadow-rose-600/20 flex items-center space-x-1.5 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

