import React, { useState, useEffect } from 'react';
import { Storage } from './lib/storage';
import { UserRole, Customer } from './types';
import { AuthPage } from './components/auth/AuthPage';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { TotalCustomersPage } from './components/admin/TotalCustomersPage';
import { PlansManagementPage } from './components/admin/PlansManagementPage';
import { ComplaintManagementPage } from './components/admin/ComplaintManagementPage';
import { PaymentsModulePage } from './components/admin/PaymentsModulePage';
import { ReportsPage } from './components/admin/ReportsPage';
import { AdminSettingsPage } from './components/admin/AdminSettingsPage';
import { CustomerDashboard } from './components/customer/CustomerDashboard';
import { initSupabaseRealtimeSync } from './services/connectionRequestService';

export default function App() {
  // Theme State
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('srcv_theme') as 'dark' | 'light') || 'dark';
  });

  // Global Realtime Synchronization with Supabase across sessions & devices
  useEffect(() => {
    const unsubRealtime = initSupabaseRealtimeSync();
    return unsubRealtime;
  }, []);

  // Auth & Session State
  const [userRole, setUserRole] = useState<UserRole | null>(() => {
    const fromUrl = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('payment') : null;
    if (fromUrl) return 'customer';
    return (localStorage.getItem('srcv_role') as UserRole) || null;
  });

  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(() => {
    const fromUrl = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('payment') : null;
    const storedRole = fromUrl ? 'customer' : ((localStorage.getItem('srcv_role') as UserRole) || null);
    const custId = localStorage.getItem('srcv_customer_id');
    if (storedRole === 'customer') {
      if (custId) {
        const found = Storage.getCustomerById(custId);
        if (found) return found;
      }
      return Storage.getCustomers()[0] || null;
    }
    return null;
  });

  // Payment Gateway status notification check
  const [paymentBanner, setPaymentBanner] = useState<{
    status: 'success' | 'failed';
    message: string;
    details?: string;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const pStatus = params.get('payment');
    if (pStatus === 'success') {
      const orderId = params.get('orderId') || '';
      const trackingId = params.get('trackingId') || '';
      return {
        status: 'success',
        message: 'Payment Successful via CCAvenue Gateway!',
        details: `Order: ${orderId}${trackingId ? ` • Ref: ${trackingId}` : ''}`,
      };
    } else if (pStatus === 'failed') {
      const reason = params.get('reason') || 'Transaction was declined or cancelled.';
      return {
        status: 'failed',
        message: 'Payment Failed or Cancelled',
        details: reason,
      };
    }
    return null;
  });

  // Active Tab & Sub-filters
  const [activeTab, setActiveTab] = useState('dashboard');
  const [tabFilter, setTabFilter] = useState<string | undefined>(undefined);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Sync theme with document element
  useEffect(() => {
    localStorage.setItem('srcv_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Subscribe to Storage reactive events
  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      if (userRole === 'customer' && currentCustomer) {
        const refreshed = Storage.getCustomerById(currentCustomer.id);
        if (refreshed) setCurrentCustomer(refreshed);
      }
    });
    return unsub;
  }, [userRole, currentCustomer]);

  const handleLogin = (role: UserRole, userPayload?: any) => {
    setUserRole(role);
    localStorage.setItem('srcv_role', role);

    if (role === 'customer' && userPayload) {
      setCurrentCustomer(userPayload);
      localStorage.setItem('srcv_customer_id', userPayload.id);
    }
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    setUserRole(null);
    setCurrentCustomer(null);
    localStorage.removeItem('srcv_role');
    localStorage.removeItem('srcv_customer_id');
  };

  const handleToggleTheme = () => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  const handleNavigate = (tab: string, filter?: string) => {
    setActiveTab(tab);
    setTabFilter(filter);
  };

  // Render Login Page if not authenticated
  if (!userRole) {
    return <AuthPage onLogin={handleLogin} />;
  }

  const userDisplayName =
    userRole === 'admin'
      ? 'Kiruba Jini R'
      : currentCustomer?.fullName || 'Subscriber';

  const userAvatar =
    userRole === 'admin'
      ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
      : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80';

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors font-sans antialiased flex flex-col md:flex-row overflow-x-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleNavigate}
        userRole={userRole}
        onLogout={handleLogout}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Top Header */}
        <Header
          role={userRole}
          userRole={userRole}
          user={userRole === 'admin' ? Storage.getAdmin() : currentCustomer}
          userName={userDisplayName}
          userAvatar={userAvatar}
          activeTab={activeTab}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onLogout={handleLogout}
          onNavigate={handleNavigate}
          onMobileMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          activeTabTitle={
            activeTab === 'dashboard'
              ? 'Dashboard'
              : activeTab === 'customers'
              ? 'Subscribers'
              : activeTab === 'plans'
              ? 'Plans Catalog'
              : activeTab === 'complaints'
              ? 'Complaints Desk'
              : activeTab === 'payments'
              ? 'Revenue & Billing'
              : activeTab === 'reports'
              ? 'Reports'
              : 'Settings'
          }
        />

        {/* Payment Gateway Status Banner */}
        {paymentBanner && (
          <div
            className={`mx-3 sm:mx-6 lg:mx-8 mt-4 p-4 rounded-2xl border text-xs flex items-center justify-between shadow-md transition-all ${
              paymentBanner.status === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              <span className="text-xl">{paymentBanner.status === 'success' ? '✅' : '⚠️'}</span>
              <div>
                <p className="font-extrabold text-sm">{paymentBanner.message}</p>
                {paymentBanner.details && (
                  <p className="text-[11px] opacity-80 mt-0.5 font-mono">{paymentBanner.details}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPaymentBanner(null);
                if (typeof window !== 'undefined') {
                  window.history.replaceState({}, document.title, window.location.pathname);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 font-bold transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Dynamic Workspace Container */}
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-16 overflow-x-hidden">
          {userRole === 'admin' ? (
            <>
              {activeTab === 'dashboard' && (
                <AdminDashboard onNavigate={handleNavigate} />
              )}

              {activeTab === 'customers' && (
                <TotalCustomersPage initialFilter={tabFilter} />
              )}

              {activeTab === 'plans' && <PlansManagementPage />}

              {activeTab === 'complaints' && (
                <ComplaintManagementPage initialFilter={tabFilter} />
              )}

              {activeTab === 'payments' && (
                <PaymentsModulePage initialFilter={tabFilter} />
              )}

              {activeTab === 'reports' && <ReportsPage />}

              {activeTab === 'settings' && <AdminSettingsPage />}
            </>
          ) : (
            currentCustomer && (
              <CustomerDashboard
                customer={currentCustomer}
                onRefreshCustomer={() => {
                  const refreshed = Storage.getCustomerById(currentCustomer.id);
                  if (refreshed) setCurrentCustomer(refreshed);
                }}
              />
            )
          )}
        </main>
      </div>
    </div>
  );
};
