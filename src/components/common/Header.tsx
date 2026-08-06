import React, { useState } from 'react';
import { Menu, LogOut, User, PhoneCall, ShieldCheck, ChevronDown } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { NotificationDropdown } from './NotificationDropdown';
import { UserRole, AdminProfile, Customer } from '../../types';

interface HeaderProps {
  role?: UserRole;
  userRole?: UserRole;
  user?: AdminProfile | Customer | null;
  userName?: string;
  userAvatar?: string;
  activeTab?: string;
  activeTabTitle?: string;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onMobileMenuToggle?: () => void;
  onNavigate?: (tab: string) => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  userRole,
  user,
  userName,
  userAvatar,
  activeTab = 'dashboard',
  activeTabTitle,
  theme,
  onToggleTheme,
  onMobileMenuToggle,
  onNavigate,
  onLogout,
}) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const effectiveRole: UserRole = userRole || role || 'admin';

  const getTitle = () => {
    if (activeTabTitle) return activeTabTitle;
    switch (activeTab) {
      case 'dashboard':
        return effectiveRole === 'admin' ? 'Administrator Operations Overview' : 'My Cable & Broadband Portal';
      case 'customers':
        return 'Customer Directory & Management';
      case 'plans':
        return 'Cable TV & Broadband Plan Catalog';
      case 'payments':
        return effectiveRole === 'admin' ? 'Revenue & Billing Collections' : 'My Payment History & Invoices';
      case 'complaints':
        return effectiveRole === 'admin' ? 'Customer Complaints & Service Tickets' : 'Service Support & Tickets';
      case 'notifications':
        return 'Notification & Alerts Center';
      case 'reports':
        return 'Business Analytics & Financial Reports';
      case 'settings':
        return 'Administrator System Configuration';
      case 'renew':
        return 'Renew Package & Explore Broadband Plans';
      case 'contact':
        return 'Contact SR Cable Vision Helpline';
      default:
        return 'SR CABLE VISION';
    }
  };

  const displayName =
    userName ||
    (user
      ? effectiveRole === 'admin'
        ? (user as AdminProfile).name || 'Kiruba Jini R'
        : (user as Customer).fullName || 'Subscriber'
      : effectiveRole === 'admin'
      ? 'Kiruba Jini R'
      : 'Subscriber');

  const subDetail =
    effectiveRole === 'admin'
      ? (user as AdminProfile)?.email || 'Administrator'
      : (user as Customer)?.customerId
      ? `ID: ${(user as Customer).customerId}`
      : 'Subscriber Account';

  return (
    <header className="h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between shadow-xs">
      {/* Left Title & Mobile Menu Button */}
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onMobileMenuToggle}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 md:hidden hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h2 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm sm:text-base tracking-tight capitalize">
            {getTitle()}
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
            SR Cable Vision Management System • Chennai Region
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        <ThemeToggle />

        <NotificationDropdown
          role={effectiveRole}
          userId={effectiveRole === 'customer' ? (user as Customer)?.id : undefined}
          onNavigate={onNavigate || (() => {})}
        />

        {/* User Profile Avatar Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center space-x-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-all text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-xs">
              {displayName.charAt(0)}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                {displayName}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
                {subDetail}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {isProfileOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 overflow-hidden text-xs text-slate-700 dark:text-slate-200 p-1 animate-in fade-in duration-150">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl mb-1">
                  <p className="font-bold text-slate-900 dark:text-white">{displayName}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{subDetail}</p>
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                    {effectiveRole === 'admin' ? 'Administrator' : 'Customer Account'}
                  </span>
                </div>

                {effectiveRole === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('settings');
                      setIsProfileOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center space-x-2 font-medium"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                    <span>Admin Settings</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('contact');
                      setIsProfileOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center space-x-2 font-medium"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-sky-500" />
                    <span>Contact Helpline</span>
                  </button>
                )}

                <div className="border-t border-slate-100 dark:border-slate-800 my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3 py-2 text-left rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 font-bold flex items-center space-x-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
