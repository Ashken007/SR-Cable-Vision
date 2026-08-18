import React, { useState } from 'react';
import { ChannelItem } from '../../types';

interface ChannelLogoBadgeProps {
  channel: ChannelItem | string;
  size?: 'sm' | 'md' | 'lg';
  showLcn?: boolean;
  className?: string;
}

export const ChannelLogoBadge: React.FC<ChannelLogoBadgeProps> = ({
  channel,
  size = 'md',
  showLcn = true,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const channelObj: ChannelItem = typeof channel === 'string'
    ? { name: channel, logo: `Data/Packages/Channel_Icons/${channel}.png` }
    : channel;

  const channelName = channelObj.name || 'Channel';
  const lcn = channelObj.lcn;

  // Build the logo image source URL
  const rawLogo = channelObj.logo || `Data/Packages/Channel_Icons/${channelName}.png`;
  const normalizedPath = rawLogo.replace(/^\.\/SCV_files\//, '').replace(/^Data\/Packages\/Channel_Icons\//, '');
  const logoUrl = `https://www.scv.in/Data/Packages/Channel_Icons/${encodeURIComponent(normalizedPath)}`;

  const sizeClasses = {
    sm: 'h-6 px-1.5 text-[10px]',
    md: 'h-8 px-2 text-xs',
    lg: 'h-10 px-2.5 text-xs',
  };

  const imgHeightClasses = {
    sm: 'max-h-4 max-w-[48px]',
    md: 'max-h-6 max-w-[64px]',
    lg: 'max-h-7 max-w-[80px]',
  };

  return (
    <div
      title={lcn ? `${channelName} (LCN ${lcn})` : channelName}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-xs select-none transition-all hover:border-sky-400 dark:hover:border-sky-500 ${sizeClasses[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src={logoUrl}
          alt={channelName}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`object-contain inline-block ${imgHeightClasses[size]}`}
          loading="lazy"
        />
      ) : (
        <span className="font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap truncate max-w-[100px]">
          {channelName}
        </span>
      )}

      {showLcn && lcn && (
        <span className="text-[9px] font-mono font-black text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-1 py-0.2 rounded border border-sky-200 dark:border-sky-900/50">
          {lcn}
        </span>
      )}
    </div>
  );
};
