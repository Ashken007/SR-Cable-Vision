import React, { useState, useEffect } from 'react';
import { Shield, Smartphone, Lock, UserPlus, ArrowRight, ShieldCheck, CheckCircle2, Sparkles, AlertCircle, KeyRound, Loader2 } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { UserRole, Customer, AdminProfile } from '../../types';
import { RegistrationModal } from './RegistrationModal';
import { fetchCustomerByMobile, updateConnectionRequestInSupabase, initSupabaseRealtimeSync } from '../../services/connectionRequestService';

interface AuthPageProps {
  onLoginSuccess?: (user: { role: UserRole; data: AdminProfile | Customer }) => void;
  onLogin?: (role: UserRole, userPayload?: any) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess, onLogin }) => {
  const triggerLoginSuccess = (role: UserRole, data: AdminProfile | Customer) => {
    if (onLoginSuccess) {
      onLoginSuccess({ role, data });
    }
    if (onLogin) {
      onLogin(role, data);
    }
  };

  const [activeTab, setActiveTab] = useState<'admin' | 'customer'>('admin');

  // Admin Login State
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // Customer Login State
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerPassword, setCustomerPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isCheckingMobile, setIsCheckingMobile] = useState(false);

  // Selected Customer for password check/creation
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerMode, setCustomerMode] = useState<'enter_mobile' | 'login_password' | 'create_password'>('enter_mobile');

  // Common UI State
  const [rememberMe, setRememberMe] = useState(true);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Keep customer list in sync with Supabase in real-time
  useEffect(() => {
    const unsub = initSupabaseRealtimeSync();
    return unsub;
  }, []);

  // Admin Direct Login Handler (No OTP)
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const admin = Storage.getAdmin();

    if (adminEmail.trim().toLowerCase() !== admin.email.toLowerCase()) {
      setErrorMsg('Unauthorized Admin Email Address. Only seeded administrator is permitted.');
      return;
    }

    if (adminPassword !== 'Rajeshjto@123') {
      setErrorMsg('Invalid admin password. Please check your credentials.');
      return;
    }

    triggerLoginSuccess('admin', admin);
  };

  // Customer Step 1: Check Registered Mobile (Async with Supabase Real-Time Sync)
  const handleCheckMobile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanMobile = customerMobile.trim();

    if (!cleanMobile || cleanMobile.length < 10) {
      setErrorMsg('Please enter a valid 10-digit registered mobile number.');
      return;
    }

    setIsCheckingMobile(true);

    try {
      // 1. Fetch latest customer details directly from Supabase / sync local storage
      const customer = await fetchCustomerByMobile(cleanMobile);

      if (!customer) {
        setErrorMsg('Mobile number not found in SR Cable Vision directory. Please register as a New Customer.');
        setIsCheckingMobile(false);
        return;
      }

      // Check if still pending admin approval
      if (customer.status === 'Pending') {
        setErrorMsg(`Your new connection request (${customer.customerId}) is PENDING ADMIN APPROVAL. SR Cable Vision Admin will activate your line shortly upon review.`);
        setIsCheckingMobile(false);
        return;
      }

      setSelectedCustomer(customer);

      if (customer.password && customer.password !== 'customer123' && customer.password.trim().length > 0) {
        setCustomerMode('login_password');
      } else {
        setCustomerMode('create_password');
      }
    } catch (err) {
      console.warn('[AuthPage] Error during mobile check:', err);
      // Fallback to local storage check
      const localCustomer = Storage.getCustomers().find((c) => c.mobile === cleanMobile);
      if (!localCustomer) {
        setErrorMsg('Mobile number not found in SR Cable Vision directory. Please register as a New Customer.');
      } else if (localCustomer.status === 'Pending') {
        setErrorMsg(`Your new connection request (${localCustomer.customerId}) is PENDING ADMIN APPROVAL. SR Cable Vision Admin will activate your line shortly upon review.`);
      } else {
        setSelectedCustomer(localCustomer);
        if (localCustomer.password && localCustomer.password !== 'customer123' && localCustomer.password.trim().length > 0) {
          setCustomerMode('login_password');
        } else {
          setCustomerMode('create_password');
        }
      }
    } finally {
      setIsCheckingMobile(false);
    }
  };

  // Customer Step 2A: Create Password (First-Time Login)
  const handleCreatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedCustomer) return;

    if (newPassword.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please verify and try again.');
      return;
    }

    // Save newly created password to customer in storage and Supabase
    await updateConnectionRequestInSupabase(selectedCustomer.id, { password: newPassword });

    const updatedCustomer = Storage.getCustomerById(selectedCustomer.id) || {
      ...selectedCustomer,
      password: newPassword,
    };

    triggerLoginSuccess('customer', updatedCustomer);
  };

  // Customer Step 2B: Login with Password
  const handleCustomerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedCustomer) return;

    const savedPass = selectedCustomer.password;
    const cleanInput = customerPassword.trim();

    if (!savedPass || cleanInput !== savedPass) {
      setErrorMsg('Incorrect password. Please try again.');
      return;
    }

    triggerLoginSuccess('customer', selectedCustomer);
  };

  // Reset Customer Login State
  const resetCustomerLogin = () => {
    setCustomerMode('enter_mobile');
    setSelectedCustomer(null);
    setCustomerPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Background Glow Accents */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <header className="p-6 max-w-7xl mx-auto w-full flex items-center justify-between z-10">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center font-black text-white text-xl shadow-xl shadow-sky-500/20 border border-sky-400/30">
            SR
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-white tracking-wide">SR CABLE VISION</h1>
            <p className="text-[10px] text-sky-400 font-bold uppercase tracking-wider">
              Cable TV & Broadband Management
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsRegisterOpen(true)}
          className="px-4 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-400 hover:text-sky-300 font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span className="hidden sm:inline">New Registration</span>
        </button>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 backdrop-blur-xl">
          {/* Unified Login Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>SR Cable Vision Secure Portal</span>
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">Welcome Back</h2>
            <p className="text-xs text-slate-400 mt-1">
              Select your user role below to sign in
            </p>
          </div>

          {/* Role Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                setErrorMsg('');
              }}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Administrator</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('customer');
                setErrorMsg('');
                resetCustomerLogin();
              }}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                activeTab === 'customer'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Customer</span>
            </button>
          </div>

          {/* Error Message Box */}
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ADMINISTRATOR LOGIN FORM */}
          {activeTab === 'admin' && (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Admin Email
                </label>
                <div className="relative">
                  <Shield className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="email"
                    name="username"
                    required
                    autoComplete="username"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="Enter admin email address"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="password"
                    name="password"
                    required
                    autoComplete="current-password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center space-x-2 text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-700 text-sky-500 focus:ring-sky-500"
                  />
                  <span>Remember Me</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-xs shadow-lg shadow-sky-500/20 flex items-center justify-center space-x-2 transition-all mt-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Login to Admin Portal</span>
              </button>
            </form>
          )}

          {/* CUSTOMER LOGIN FORM */}
          {activeTab === 'customer' && (
            <>
              {/* STEP 1: Enter Registered Mobile Number */}
              {customerMode === 'enter_mobile' && (
                <form onSubmit={handleCheckMobile} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">
                      Registered Mobile Number
                    </label>
                    <div className="relative">
                      <Smartphone className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                      <input
                        type="tel"
                        name="username"
                        required
                        maxLength={10}
                        autoComplete="username"
                        value={customerMobile}
                        onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="e.g. 9876543210"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center space-x-2 text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-700 text-sky-500 focus:ring-sky-500"
                      />
                      <span>Remember Me</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setIsRegisterOpen(true)}
                      className="text-sky-400 hover:underline font-semibold cursor-pointer"
                    >
                      New Connection?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isCheckingMobile}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-60 text-white font-extrabold text-xs shadow-lg shadow-sky-500/20 flex items-center justify-center space-x-2 transition-all mt-2 cursor-pointer"
                  >
                    {isCheckingMobile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Account...</span>
                      </>
                    ) : (
                      <>
                        <span>Continue</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* STEP 2A: Create Password (First Time User) */}
              {customerMode === 'create_password' && selectedCustomer && (
                <form onSubmit={handleCreatePassword} className="space-y-4">
                  {/* User Badge */}
                  <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-[11px]">Subscriber:</span>
                      <button
                        type="button"
                        onClick={resetCustomerLogin}
                        className="text-[11px] font-bold text-sky-400 underline hover:text-sky-300 cursor-pointer"
                      >
                        Change Mobile
                      </button>
                    </div>
                    <h4 className="font-extrabold text-white text-sm mt-0.5">{selectedCustomer.fullName}</h4>
                    <p className="text-[11px] text-slate-300 font-mono mt-0.5">Mobile: +91 {selectedCustomer.mobile}</p>
                    <p className="text-[10px] text-amber-400 font-semibold mt-1">
                      ✨ First-time login detected. Please create a password for your account.
                    </p>
                  </div>

                  {/* Hidden Username for Browser Password Manager */}
                  <input type="hidden" name="username" value={selectedCustomer.mobile} />

                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">
                      Create Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                      <input
                        type="password"
                        name="password"
                        required
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Create a new password"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                      <input
                        type="password"
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password to confirm"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={resetCustomerLogin}
                      className="w-1/3 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-bold cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save Password & Log In</span>
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2B: Login with Existing Password */}
              {customerMode === 'login_password' && selectedCustomer && (
                <form onSubmit={handleCustomerLogin} className="space-y-4">
                  {/* User Info Badge */}
                  <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-[11px]">Subscriber:</span>
                      <button
                        type="button"
                        onClick={resetCustomerLogin}
                        className="text-[11px] font-bold text-sky-400 underline hover:text-sky-300 cursor-pointer"
                      >
                        Change Number
                      </button>
                    </div>
                    <h4 className="font-extrabold text-white text-sm mt-0.5">{selectedCustomer.fullName}</h4>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">+91 {selectedCustomer.mobile}</p>
                  </div>

                  {/* Username for Chrome Password Manager */}
                  <input type="hidden" name="username" value={selectedCustomer.mobile} />

                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">
                      Account Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                      <input
                        type="password"
                        name="password"
                        required
                        autoComplete="current-password"
                        value={customerPassword}
                        onChange={(e) => setCustomerPassword(e.target.value)}
                        placeholder="Enter your account password"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={resetCustomerLogin}
                      className="w-1/3 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-bold cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-xs shadow-lg shadow-sky-500/20 flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Log In to Dashboard</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* New Customer Registration CTA Box */}
          <div className="mt-6 p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center">
            <p className="text-xs text-slate-400 mb-2">Need a new Cable TV or Fiber Broadband connection?</p>
            <button
              type="button"
              onClick={() => setIsRegisterOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold text-xs border border-slate-700 transition-colors flex items-center justify-center space-x-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register New Connection</span>
            </button>
          </div>
        </div>
      </main>

      {/* Registration Modal Component */}
      <RegistrationModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onSuccessLogin={(customer) => {
          triggerLoginSuccess('customer', customer);
        }}
      />

      {/* Footer */}
      <footer className="p-4 text-center text-[11px] text-slate-500 border-t border-slate-900 z-10">
        SR CABLE VISION • Proprietary Cable Operator Platform • Admin Contact: +91 9487865332
      </footer>
    </div>
  );
};
