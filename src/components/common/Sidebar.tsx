import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Tv,
  CreditCard,
  MessageSquareWarning,
  FileBarChart2,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  UserCheck,
  X
} from 'lucide-react';
import { UserRole } from '../../types';
import { Storage } from '../../lib/storage';

interface SidebarProps {
  userRole: UserRole;
  activeTab: string;
  setActiveTab: (tab: string, filter?: string) => void;
  onLogout: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ForwardRefExoticComponent<any>;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  userRole,
  activeTab,
  setActiveTab,
  onLogout,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const adminMenuItems: MenuItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'customers', label: 'Subscribers', icon: Users, badge: Storage.getCustomers().length },
    { id: 'plans', label: 'Plans Catalog', icon: Tv },
    { id: 'payments', label: 'Revenue & Billing', icon: CreditCard },
    {
      id: 'complaints',
      label: 'Complaints Desk',
      icon: MessageSquareWarning,
      badge: Storage.getComplaints().filter((c) => c.status === 'Open' || c.status === 'Pending').length,
    },
    { id: 'reports', label: 'Reports', icon: FileBarChart2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const customerMenuItems: MenuItem[] = [
    { id: 'dashboard', label: 'My Subscription', icon: LayoutDashboard },
  ];

  const menuItems = userRole === 'admin' ? adminMenuItems : customerMenuItems;

  const handleNavClick = (id: string) => {
    setActiveTab(id);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const renderContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full">
      {/* Brand Logo & Title Header */}
      <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/60">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center font-black text-white text-base shadow-lg shadow-sky-500/20 border border-sky-400/30 shrink-0">
            SR
          </div>
          {(!isCollapsed || isMobileDrawer) && (
            <div className="truncate">
              <h1 className="font-extrabold text-sm text-white tracking-wide leading-none">
                SR CABLE VISION
              </h1>
              <p className="text-[10px] text-sky-400 font-semibold tracking-wider uppercase mt-1 flex items-center">
                {userRole === 'admin' ? (
                  <>
                    <Shield className="w-2.5 h-2.5 mr-1" /> Administrator
                  </>
                ) : (
                  <>
                    <UserCheck className="w-2.5 h-2.5 mr-1" /> Customer Portal
                  </>
                )}
              </p>
            </div>
          )}
        </div>

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors border border-slate-700/60 hidden md:flex"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-xl font-medium text-xs transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold shadow-md shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
              title={isCollapsed && !isMobileDrawer ? item.label : undefined}
            >
              <div className="flex items-center space-x-3 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {(!isCollapsed || isMobileDrawer) && <span className="truncate">{item.label}</span>}
              </div>

              {(!isCollapsed || isMobileDrawer) && item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/40 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (onCloseMobile) onCloseMobile();
            onLogout();
          }}
          className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!isCollapsed || isMobileDrawer) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (hidden on mobile < md) */}
      <aside
        className={`hidden md:flex relative z-30 bg-slate-900 border-r border-slate-800 text-slate-300 transition-all duration-300 flex-col shrink-0 min-h-screen ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Backdrop & Drawer (shown on mobile when isMobileOpen = true) */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />

          {/* Slide-out Drawer */}
          <aside className="relative z-50 w-72 max-w-[85vw] bg-slate-900 text-slate-300 h-full shadow-2xl border-r border-slate-800 flex flex-col animate-in slide-in-from-left duration-200">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
