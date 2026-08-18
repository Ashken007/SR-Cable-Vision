import React, { useState, useEffect } from 'react';
import { X, Save, Tv, Plus, Trash2, Hash, Image as ImageIcon, Search } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Plan, ConnectionType, ChannelItem } from '../../types';
import { ChannelLogoBadge } from '../common/ChannelLogoBadge';

interface PlanModalProps {
  isOpen: boolean;
  plan?: Plan | null;
  onClose: () => void;
  onSave: () => void;
}

const CATEGORIES = ['Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada', 'FTA', 'Combo', 'Broadband'] as const;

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
  const [category, setCategory] = useState<string>('Tamil');
  const [internetSpeed, setInternetSpeed] = useState('');
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [newChName, setNewChName] = useState('');
  const [newChLcn, setNewChLcn] = useState('');
  const [channelSearch, setChannelSearch] = useState('');
  const [featureInput, setFeatureInput] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [status, setStatus] = useState<'Active' | 'Disabled'>('Active');
  const [popular, setPopular] = useState<boolean>(false);

  useEffect(() => {
    if (plan) {
      setName(plan.name || '');
      setPrice(plan.price || 350);
      setValidityMonths(plan.validityMonths || 1);
      setDescription(plan.description || '');
      setConnectionType(plan.connectionType || 'Cable TV');
      setCategory(plan.category || 'Tamil');
      setInternetSpeed(plan.internetSpeed || '');
      setChannels(
        plan.channels && plan.channels.length > 0
          ? plan.channels
          : (plan.channelList || []).map((chName) => ({
              name: chName,
              logoUrl: `https://www.scv.in/Data/Packages/Channel_Icons/${chName.replace(/\s+/g, '%20')}.png`,
            }))
      );
      setFeatures(plan.features || []);
      setStatus(plan.status || 'Active');
      setPopular(!!plan.popular);
    } else {
      setName('');
      setPrice(350);
      setValidityMonths(1);
      setDescription('');
      setConnectionType('Cable TV');
      setCategory('Tamil');
      setInternetSpeed('');
      setChannels([
        { name: 'SUN TV', lcn: 100, logoUrl: 'https://www.scv.in/Data/Packages/Channel_Icons/SUN%20TV.png' },
        { name: 'KTV', lcn: 101, logoUrl: 'https://www.scv.in/Data/Packages/Channel_Icons/KTV.png' },
        { name: 'STAR VIJAY', lcn: 153, logoUrl: 'https://www.scv.in/Data/Packages/Channel_Icons/STAR%20VIJAY.png' },
      ]);
      setFeatures(['All Regional Free-to-Air Channels', 'Crystal Clear Digital Quality']);
      setStatus('Active');
      setPopular(false);
    }
  }, [plan, isOpen]);

  if (!isOpen) return null;

  const handleAddChannel = () => {
    const trimmed = newChName.trim();
    if (!trimmed) return;
    const lcnNum = newChLcn.trim() ? Number(newChLcn.trim()) : undefined;
    const newChannel: ChannelItem = {
      name: trimmed.toUpperCase(),
      lcn: lcnNum,
      logoUrl: `https://www.scv.in/Data/Packages/Channel_Icons/${trimmed.toUpperCase().replace(/\s+/g, '%20')}.png`,
    };
    setChannels([...channels, newChannel]);
    setNewChName('');
    setNewChLcn('');
  };

  const handleRemoveChannel = (indexToRemove: number) => {
    setChannels(channels.filter((_, idx) => idx !== indexToRemove));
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

    const channelNames = channels.map((c) => c.name);

    if (plan) {
      Storage.updatePlan(plan.id, {
        name,
        price: Number(price),
        validityMonths: Number(validityMonths),
        description,
        connectionType,
        category,
        internetSpeed: internetSpeed || undefined,
        channels,
        channelList: channelNames,
        channelCount: channels.length,
        features,
        status,
        popular,
      });
    } else {
      Storage.addPlan({
        name,
        price: Number(price),
        validityMonths: Number(validityMonths),
        description,
        connectionType,
        category,
        internetSpeed: internetSpeed || undefined,
        channels,
        channelList: channelNames,
        channelCount: channels.length,
        features,
        status,
        popular,
      });
    }

    onSave();
    onClose();
  };

  const filteredChannels = channels.filter((c) =>
    c.name.toLowerCase().includes(channelSearch.toLowerCase()) ||
    (c.lcn !== undefined && c.lcn.toString().includes(channelSearch))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        <div className="bg-slate-900 px-6 py-4 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                {plan ? 'Edit Subscription Package' : 'Create SCV Subscription Package'}
              </h3>
              <p className="text-xs text-slate-400">SR Cable Vision Package & Channel Manager</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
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
                placeholder="e.g. SCV TAMIL SILVER"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Monthly Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Language / Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Connection Type
              </label>
              <select
                value={connectionType}
                onChange={(e) => setConnectionType(e.target.value as ConnectionType)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="Cable TV">Cable TV</option>
                <option value="High-Speed Broadband">High-Speed Broadband</option>
                <option value="Combo (Cable + Broadband)">Combo (Cable + Broadband)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Validity (Months)
              </label>
              <select
                value={validityMonths}
                onChange={(e) => setValidityMonths(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value={1}>1 Month</option>
                <option value={3}>3 Months</option>
                <option value={6}>6 Months</option>
                <option value={12}>12 Months (1 Year)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Package Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short plan summary for subscribers"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          {/* CHANNEL LINEUP & LOGO MANAGER */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Channel Lineup & Logos ({channels.length} channels)
                </h4>
                <p className="text-[11px] text-slate-500">Official SCV Channel numbers and logo badges</p>
              </div>
              <div className="w-44 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={channelSearch}
                  onChange={(e) => setChannelSearch(e.target.value)}
                  placeholder="Filter channels..."
                  className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            {/* Add Channel Form */}
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <input
                type="text"
                value={newChName}
                onChange={(e) => setNewChName(e.target.value)}
                placeholder="Channel Name (e.g. SUN TV)"
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 font-semibold"
              />
              <div className="w-24 relative">
                <input
                  type="number"
                  value={newChLcn}
                  onChange={(e) => setNewChLcn(e.target.value)}
                  placeholder="LCN #"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
              <button
                type="button"
                onClick={handleAddChannel}
                className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {/* Channels Badges Grid */}
            <div className="max-h-48 overflow-y-auto p-2 bg-white dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-700/80">
              {filteredChannels.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  {channelSearch ? 'No channels matched search.' : 'No channels added yet.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {filteredChannels.map((ch, idx) => {
                    const originalIdx = channels.findIndex(
                      (c) => c.name === ch.name && c.lcn === ch.lcn
                    );
                    return (
                      <div
                        key={idx}
                        className="relative group p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center space-x-2 overflow-hidden"
                      >
                        <ChannelLogoBadge channel={ch} size="sm" showLcn={false} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
                            {ch.name}
                          </p>
                          {ch.lcn !== undefined && (
                            <span className="text-[9px] font-mono font-bold text-sky-600 dark:text-sky-400">
                              CH {ch.lcn}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveChannel(originalIdx !== -1 ? originalIdx : idx)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-md bg-rose-500 text-white hover:bg-rose-600 transition-opacity"
                          title="Remove channel"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md flex items-center space-x-1.5"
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

