import React, { useState, useEffect } from 'react';
import { X, Save, Tv, Plus, Trash2 } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Plan, ConnectionType } from '../../types';

interface PlanModalProps {
  isOpen: boolean;
  plan?: Plan | null;
  onClose: () => void;
  onSave: () => void;
}

export const PlanModal: React.FC<PlanModalProps> = ({
  isOpen,
  plan,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState<number>(350);
  const [validityMonths, setValidityMonths] = useState<number>(1);
  const [description, setDescription] = useState('');
  const [connectionType, setConnectionType] = useState<ConnectionType>('Cable TV');
  const [internetSpeed, setInternetSpeed] = useState('');
  const [channelInput, setChannelInput] = useState('');
  const [channelList, setChannelList] = useState<string[]>([]);
  const [featureInput, setFeatureInput] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [status, setStatus] = useState<'Active' | 'Disabled'>('Active');

  useEffect(() => {
    if (plan) {
      setName(plan.name || '');
      setPrice(plan.price || 350);
      setValidityMonths(plan.validityMonths || 1);
      setDescription(plan.description || '');
      setConnectionType(plan.connectionType || 'Cable TV');
      setInternetSpeed(plan.internetSpeed || '');
      setChannelList(plan.channelList || []);
      setFeatures(plan.features || []);
      setStatus(plan.status || 'Active');
    } else {
      setName('');
      setPrice(350);
      setValidityMonths(1);
      setDescription('');
      setConnectionType('Cable TV');
      setInternetSpeed('');
      setChannelList(['Star Vijay HD', 'Sun TV HD', 'KTV HD', 'Colors Tamil HD']);
      setFeatures(['250+ Digital Channels', 'Free STB Servicing']);
      setStatus('Active');
    }
  }, [plan, isOpen]);

  if (!isOpen) return null;

  const handleAddChannel = () => {
    if (channelInput.trim()) {
      setChannelList([...channelList, channelInput.trim()]);
      setChannelInput('');
    }
  };

  const handleAddFeature = () => {
    if (featureInput.trim()) {
      setFeatures([...features, featureInput.trim()]);
      setFeatureInput('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;

    if (plan) {
      Storage.updatePlan(plan.id, {
        name,
        price: Number(price),
        validityMonths: Number(validityMonths),
        description,
        connectionType,
        internetSpeed,
        channelList,
        features,
        status,
      });
    } else {
      Storage.addPlan({
        name,
        price: Number(price),
        validityMonths: Number(validityMonths),
        description,
        connectionType,
        internetSpeed: internetSpeed || undefined,
        channelCount: channelList.length || 200,
        channelList,
        features,
        status,
      });
    }

    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        <div className="bg-slate-900 px-6 py-5 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                {plan ? 'Edit Subscription Plan' : 'Create New Subscription Plan'}
              </h3>
              <p className="text-xs text-slate-400">SR Cable Vision Subscription Catalog</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Plan Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Silver HD Cable Pack"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Monthly Price (₹) *
              </label>
              <input
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Validity (Months)
              </label>
              <select
                value={validityMonths}
                onChange={(e) => setValidityMonths(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value={1}>1 Month</option>
                <option value={3}>3 Months</option>
                <option value={6}>6 Months</option>
                <option value={12}>12 Months (1 Year)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Connection Type
              </label>
              <select
                value={connectionType}
                onChange={(e) => setConnectionType(e.target.value as ConnectionType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="Cable TV">Cable TV</option>
                <option value="High-Speed Broadband">High-Speed Broadband</option>
                <option value="Combo (Cable + Broadband)">Combo (Cable + Broadband)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Internet Speed (Optional)
              </label>
              <input
                type="text"
                value={internetSpeed}
                onChange={(e) => setInternetSpeed(e.target.value)}
                placeholder="e.g. 100 Mbps"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short plan summary for subscribers"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          {/* Channels Tags Manager */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Featured Channel Tags
            </label>
            <div className="flex space-x-2 mb-2">
              <input
                type="text"
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                placeholder="Add Channel name (e.g. Sun TV HD)"
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddChannel}
                className="px-3 py-1.5 rounded-xl bg-sky-600 text-white font-bold text-xs"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {channelList.map((ch, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-300 border border-sky-500/20"
                >
                  {ch}
                  <button
                    type="button"
                    onClick={() => setChannelList(channelList.filter((_, i) => i !== idx))}
                    className="ml-1 text-slate-400 hover:text-rose-500"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md flex items-center space-x-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Save Plan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
