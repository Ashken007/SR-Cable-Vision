import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building,
  Key,
  Database,
  Save,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Tv,
  AlertTriangle,
  X,
  Cloud,
  RefreshCw,
  Copy,
  Check,
  Smartphone,
  Laptop
} from 'lucide-react';
import { Storage } from '../../lib/storage';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { fetchConnectionRequestsFromSupabase } from '../../services/connectionRequestService';

export const AdminSettingsPage: React.FC = () => {
  const [companyName, setCompanyName] = useState('SR CABLE VISION');
  const [tagline, setTagline] = useState('Digital Cable TV & High-Speed Optical Fiber Network');
  const [gstin, setGstin] = useState('33ABCDE1234F1ZH');
  const [phone, setPhone] = useState('9487865332');
  const [email, setEmail] = useState('sragencies1976@gmail.com');
  const [address, setAddress] = useState('No. 14 Canal Bank Road, Anna Nagar, Chennai - 600040');

  const [savedToast, setSavedToast] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);

  // Supabase Cloud Sync Diagnostics
  const [syncStatus, setSyncStatus] = useState<'checking' | 'connected' | 'table_missing' | 'error'>('checking');
  const [statusMessage, setStatusMessage] = useState('Checking Supabase cloud connection...');
  const [copiedSql, setCopiedSql] = useState(false);
  const [isTestingSync, setIsTestingSync] = useState(false);

  const supabaseSqlScript = `-- 1. Create connection_requests table in Supabase
CREATE TABLE IF NOT EXISTS public.connection_requests (
  id TEXT PRIMARY KEY,
  customer_id TEXT,
  stb_id TEXT,
  full_name TEXT NOT NULL,
  email TEXT,
  mobile TEXT NOT NULL,
  address TEXT,
  area TEXT,
  pincode TEXT,
  installation_address TEXT,
  gov_id_type TEXT,
  gov_id_url TEXT,
  connection_type TEXT,
  plan_id TEXT,
  plan_name TEXT,
  plan_price NUMERIC,
  plan_validity_months INTEGER DEFAULT 1,
  plan_start_date TEXT,
  plan_expiry_date TEXT,
  status TEXT DEFAULT 'Pending',
  outstanding_balance NUMERIC DEFAULT 0,
  password TEXT DEFAULT 'customer123',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS) & Public Policies
ALTER TABLE public.connection_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access" ON public.connection_requests
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert access" ON public.connection_requests
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update access" ON public.connection_requests
  FOR UPDATE USING (true);

CREATE POLICY "Allow public delete access" ON public.connection_requests
  FOR DELETE USING (true);

-- 3. Enable Realtime cross-device sync
ALTER PUBLICATION supabase_realtime ADD TABLE public.connection_requests;`;

  const checkSupabaseStatus = async () => {
    setIsTestingSync(true);
    setSyncStatus('checking');
    setStatusMessage('Checking Supabase database...');

    try {
      const { data, error } = await supabase
        .from('connection_requests')
        .select('*')
        .limit(1);

      if (error) {
        if (error.message.includes('Could not find the table') || error.code === 'PGRST205') {
          setSyncStatus('table_missing');
          setStatusMessage('Supabase URL connected, but table "connection_requests" has not been created yet in Supabase SQL Editor.');
        } else {
          setSyncStatus('error');
          setStatusMessage(`Supabase error: ${error.message}`);
        }
      } else {
        setSyncStatus('connected');
        setStatusMessage('Supabase Cloud Database connected & live! Multi-device synchronization is active.');
      }
    } catch (err: any) {
      setSyncStatus('error');
      setStatusMessage(`Connection failed: ${err?.message || 'Network error'}`);
    } finally {
      setIsTestingSync(false);
    }
  };

  useEffect(() => {
    checkSupabaseStatus();
  }, []);

  const handleCopySql = () => {
    navigator.clipboard.writeText(supabaseSqlScript);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const handleManualSyncNow = async () => {
    setIsTestingSync(true);
    try {
      await fetchConnectionRequestsFromSupabase();
      setSavedToast('Synchronized with Supabase Cloud!');
      setTimeout(() => setSavedToast(''), 2500);
      await checkSupabaseStatus();
    } catch (err) {
      console.error(err);
    } finally {
      setIsTestingSync(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedToast('Company profile & tax details updated!');
    setTimeout(() => setSavedToast(''), 2000);
  };

  const handleConfirmResetDatabase = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-lg text-slate-900 dark:text-white">Admin System Configuration</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Company info, invoice headers, tax GSTIN, and database maintenance
            </p>
          </div>
        </div>
      </div>

      {savedToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold text-xs text-center flex items-center justify-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Cable Operator Profile Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Building className="w-4 h-4 text-sky-500" />
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Cable Vision Operator Profile & Billing Header
          </h4>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Company Name
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 font-bold focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                GSTIN Tax Number
              </label>
              <input
                type="text"
                required
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Company Tagline / Invoice Subtitle
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Helpline Phone
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Official Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Head Office Street Address
            </label>
            <textarea
              rows={2}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-md flex items-center space-x-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Save Profile Settings</span>
            </button>
          </div>
        </form>
      </div>

      {/* Supabase Cloud Multi-Device Sync Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2">
            <Cloud className="w-5 h-5 text-emerald-500" />
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Cloud Multi-Device Sync (Supabase)
            </h4>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleManualSyncNow}
              disabled={isTestingSync}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center space-x-1.5 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTestingSync ? 'animate-spin text-sky-500' : ''}`} />
              <span>{isTestingSync ? 'Checking...' : 'Test Connection & Sync'}</span>
            </button>
          </div>
        </div>

        {/* Sync Status Banner */}
        <div className={`p-4 rounded-2xl border text-xs flex items-start space-x-3 ${
          syncStatus === 'connected'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
            : syncStatus === 'table_missing'
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
        }`}>
          {syncStatus === 'connected' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="font-extrabold flex items-center space-x-2">
              <span>
                {syncStatus === 'connected'
                  ? 'Multi-Device Sync is Active'
                  : syncStatus === 'table_missing'
                  ? 'Action Required: Database Table Not Created in Supabase'
                  : 'Supabase Cloud Connection Issue'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">{statusMessage}</p>
          </div>
        </div>

        {/* Device Flow Explanation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-xs">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500 shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200">Mobile Device</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Customer registers connection request on mobile browser.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0">
              <Laptop className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200">Laptop / Admin PC</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Admin dashboard receives live request instantly via Supabase Realtime without refresh.
              </p>
            </div>
          </div>
        </div>

        {/* 1-Click SQL Setup Guide */}
        {syncStatus !== 'connected' && (
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-white space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="font-bold text-xs text-sky-400">1-Step Setup in Supabase Dashboard</p>
                <p className="text-[11px] text-slate-400">
                  Open your <strong>Supabase Dashboard &gt; SQL Editor</strong>, paste this query, and click <strong>Run</strong>:
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopySql}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shrink-0"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'Copied to Clipboard!' : 'Copy SQL Script'}</span>
              </button>
            </div>

            <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-400 overflow-x-auto max-h-48 leading-relaxed">
              {supabaseSqlScript}
            </pre>
          </div>
        )}
      </div>

      {/* Database Maintenance Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Database className="w-4 h-4 text-rose-500" />
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">Database Reset & Re-Seed</h4>
        </div>

        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 space-y-2">
          <p className="font-bold">Caution: Resetting application state</p>
          <p className="text-[11px] leading-relaxed">
            This action will clear custom local storage data and restore initial seed subscribers, sample invoices, and complaints.
          </p>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm mt-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Database to Seed State</span>
          </button>
        </div>
      </div>

      {/* Reset Database Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Reset Application Database</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Restore Seed Data</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs leading-relaxed">
              <strong>Warning:</strong> This will wipe current custom customers, payment records, and complaints and restore the original sample dataset.
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetDatabase}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-lg shadow-rose-600/20 flex items-center space-x-1.5 transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Confirm Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
