import React, { useState, useEffect } from 'react';
import { Bell, CheckCheck, Trash2, ShieldAlert, UserPlus, CreditCard, AlertCircle, RefreshCw } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { UserRole, NotificationItem } from '../../types';

interface NotificationDropdownProps {
  role: UserRole;
  userId?: string;
  onNavigate?: (tab: string) => void;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ role, userId, onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>(() => Storage.getNotifications());

  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      setAllNotifications(Storage.getNotifications());
    });
    return unsub;
  }, []);

  // Filter relevant notifications
  const userNotifications = allNotifications.filter((n) => {
    if (role === 'admin') {
      return n.targetRole === 'admin' || n.targetRole === 'all';
    } else {
      return (n.targetRole === 'customer' || n.targetRole === 'all') && (n.userId === userId || !n.userId);
    }
  });

  const unreadCount = userNotifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = () => {
    Storage.markAllNotificationsAsRead(role, userId);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'Customer Registered':
        return <UserPlus className="w-4 h-4 text-sky-400" />;
      case 'Payment Success':
        return <CreditCard className="w-4 h-4 text-emerald-400" />;
      case 'Renewal Request':
      case 'Renewal Approved':
        return <RefreshCw className="w-4 h-4 text-purple-400" />;
      case 'Complaint Raised':
      case 'Complaint Closed':
        return <AlertCircle className="w-4 h-4 text-amber-400" />;
      default:
        return <ShieldAlert className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700/60 shadow-sm"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900 animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden text-slate-800 dark:text-slate-100 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Bell className="w-4 h-4 text-sky-500" />
                <h4 className="font-bold text-sm">Notifications</h4>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs text-sky-600 dark:text-sky-400 hover:underline flex items-center space-x-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark read</span>
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
              {userNotifications.length === 0 ? (
                <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                  No notifications yet.
                </div>
              ) : (
                userNotifications.map((notif, idx) => (
                  <div
                    key={`${notif.id}-${idx}`}
                    onClick={() => {
                      Storage.markNotificationAsRead(notif.id);
                      if (notif.link && onNavigate) {
                        onNavigate(notif.link);
                        setIsOpen(false);
                      }
                    }}
                    className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer flex items-start space-x-3 ${
                      !notif.isRead ? 'bg-sky-50/50 dark:bg-sky-950/20' : ''
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/50 shrink-0 mt-0.5">
                      {getIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between space-x-2">
                        <p className={`text-xs font-semibold truncate ${!notif.isRead ? 'text-sky-900 dark:text-sky-300' : 'text-slate-700 dark:text-slate-300'}`}>
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        Storage.deleteNotification(notif.id);
                      }}
                      className="text-slate-400 hover:text-rose-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {role === 'admin' && (
              <div className="p-2.5 text-center bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigate) onNavigate('notifications');
                    setIsOpen(false);
                  }}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  View Notification Center →
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
