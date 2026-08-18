import React, { useState } from 'react';
import { ChannelItem } from '../../types';
import { ChannelLogoBadge } from './ChannelLogoBadge';
import { Tv, X, Search } from 'lucide-react';

interface ChannelLogoGridProps {
  channels?: (ChannelItem | string)[];
  limit?: number;
  planName?: string;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
}

export const ChannelLogoGrid: React.FC<ChannelLogoGridProps> = ({
  channels = [],
  limit = 8,
  planName,
  size = 'md',
  showCount = true,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  if (!channels || channels.length === 0) {
    return (
      <div className="text-[11px] text-slate-400 italic">
        No channel lineup attached to this pack.
      </div>
    );
  }

  const visibleChannels = channels.slice(0, limit);
  const remainingCount = channels.length - limit;

  const filteredChannels = channels.filter((ch) => {
    const name = typeof ch === 'string' ? ch : ch.name;
    const lcn = typeof ch === 'string' ? '' : (ch.lcn ? String(ch.lcn) : '');
    const q = searchQuery.toLowerCase();
    return name.toLowerCase().includes(q) || lcn.includes(q);
  });

  return (
    <div className="space-y-2">
      {showCount && (
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Tv className="w-3 h-3 text-sky-500" />
            <span>Channel Lineup ({channels.length} Channels)</span>
          </span>
          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="text-[11px] font-bold text-sky-600 hover:text-sky-500 dark:text-sky-400 hover:underline"
            >
              View all ({channels.length})
            </button>
          )}
        </div>
      )}

      {/* Channel Logo Badges */}
      <div className="flex flex-wrap gap-1.5 items-center">
        {visibleChannels.map((ch, idx) => (
          <ChannelLogoBadge key={idx} channel={ch} size={size} />
        ))}

        {remainingCount > 0 && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="h-8 px-2.5 rounded-lg border border-dashed border-sky-300 dark:border-sky-700/70 bg-sky-50/60 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-[11px] font-extrabold hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors flex items-center gap-1"
          >
            <span>+{remainingCount} more</span>
          </button>
        )}
      </div>

      {/* All Channels Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 flex flex-col max-h-[85vh]">
            <div className="bg-slate-900 px-6 py-4 border-b border-slate-800 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
                  <Tv className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">
                    {planName ? `${planName} Lineup` : 'Complete Channel Lineup'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Total {channels.length} Channels included in this pack
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setSearchQuery('');
                }}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search filter inside modal */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by channel name or LCN number..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Modal Channel List */}
            <div className="p-5 overflow-y-auto flex-1">
              <div className="flex flex-wrap gap-2">
                {filteredChannels.map((ch, idx) => (
                  <ChannelLogoBadge key={idx} channel={ch} size="md" />
                ))}
                {filteredChannels.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400 w-full">
                    No channels matched "{searchQuery}"
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setSearchQuery('');
                }}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors"
              >
                Close Lineup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
