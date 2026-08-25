import React, { useState, useEffect } from 'react';
import { X, Check, User, Save, MapPin, Tv, KeyRound, ArrowRightLeft, Trash2 } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Customer, ConnectionType, CustomerStatus } from '../../types';
import { submitNewConnectionRequest, updateConnectionRequestInSupabase } from '../../services/connectionRequestService';

interface CustomerModalProps {
  isOpen: boolean;
  customer?: Customer | null;
  mode?: 'add' | 'edit' | 'transfer' | 'reset';
  onClose: () => void;
  onSave: () => void;
  onDelete?: (customer: Customer) => void;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  isOpen,
  customer,
  mode = 'add',
  onClose,
  onSave,
  onDelete,
}) => {
  const plans = Storage.getPlans().filter((p) => p.status === 'Active');

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('Anna Nagar');
  const [pincode, setPincode] = useState('600040');
  const [installationAddress, setInstallationAddress] = useState('');
  const [connectionType, setConnectionType] = useState<ConnectionType>('Combo (Cable + Broadband)');
  const [planId, setPlanId] = useState('');
  const [status, setStatus] = useState<CustomerStatus>('Active');
  const [outstandingBalance, setOutstandingBalance] = useState<number>(0);
  const [newPassword, setNewPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (customer) {
      setFullName(customer.fullName || '');
      setEmail(customer.email || '');
      setMobile(customer.mobile || '');
      setAddress(customer.address || '');
      setArea(customer.area || 'Anna Nagar');
      setPincode(customer.pincode || '600040');
      setInstallationAddress(customer.installationAddress || '');
      setConnectionType(customer.connectionType || 'Combo (Cable + Broadband)');
      setPlanId(customer.planId || (plans[0]?.id || ''));
      setStatus(customer.status || 'Active');
      setOutstandingBalance(customer.outstandingBalance || 0);
    } else {
      setFullName('');
      setEmail('');
      setMobile('');
      setAddress('');
      setArea('Anna Nagar');
      setPincode('600040');
      setInstallationAddress('');
      setConnectionType('Combo (Cable + Broadband)');
      setPlanId(plans[0]?.id || '');
      setStatus('Active');
      setOutstandingBalance(0);
    }
  }, [customer, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'reset') {
      if (!newPassword || newPassword.length < 4) {
        setErrorMsg('Password must be at least 4 characters long.');
        return;
      }
      if (customer) {
        await updateConnectionRequestInSupabase(customer.id, { password: newPassword });
        Storage.addNotification({
          userId: customer.id,
          targetRole: 'customer',
          title: 'Account Password Reset',
          message: 'Your account login password has been reset by Administrator.',
          type: 'System Alert',
          isRead: false,
        });
      }
      onSave();
      onClose();
      return;
    }

    if (!fullName || !mobile || !area || !pincode || !address) {
      setErrorMsg('Please fill in all mandatory customer fields.');
      return;
    }

    const selectedPlan = Storage.getPlanById(planId) || plans[0];
    const planName = selectedPlan?.name || 'Standard Pack';
    const planPrice = selectedPlan?.price || 350;
    const planValidity = selectedPlan?.validityMonths || 1;

    if (mode === 'add') {
      const randNum = Math.floor(1000 + Math.random() * 9000);
      const customerId = `SRCV-2026-${randNum}`;
      const stbId = `STB-${Math.floor(900000 + Math.random() * 900000)}`;

      const startDate = new Date().toISOString().split('T')[0];
      const expDate = new Date();
      expDate.setMonth(expDate.getMonth() + planValidity);

      await submitNewConnectionRequest({
        customerId,
        stbId,
        fullName,
        email: email || `${mobile}@srcablevision.com`,
        mobile,
        address,
        area,
        pincode,
        installationAddress: installationAddress || `${address}, ${area}`,
        connectionType,
        planId: selectedPlan?.id || 'plan-1',
        planName,
        planPrice,
        planValidityMonths: planValidity,
        planStartDate: startDate,
        planExpiryDate: expDate.toISOString().split('T')[0],
        status,
        outstandingBalance: Number(outstandingBalance),
        password: 'customer123',
      });
    } else if (mode === 'edit' || mode === 'transfer') {
      if (customer) {
        await updateConnectionRequestInSupabase(customer.id, {
          fullName,
          email,
          mobile,
          address,
          area,
          pincode,
          installationAddress,
          connectionType,
          planId: selectedPlan?.id || customer.planId,
          planName: selectedPlan?.name || customer.planName,
          planPrice: selectedPlan?.price || customer.planPrice,
          status,
          outstandingBalance: Number(outstandingBalance),
        });
      }
    }

    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="bg-slate-900 px-6 py-5 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              {mode === 'transfer' ? (
                <ArrowRightLeft className="w-5 h-5" />
              ) : mode === 'reset' ? (
                <KeyRound className="w-5 h-5" />
              ) : (
                <User className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="font-extrabold text-base capitalize">
                {mode === 'add' && 'Add New Customer Profile'}
                {mode === 'edit' && 'Edit Customer Details'}
                {mode === 'transfer' && 'Transfer Customer Connection Area'}
                {mode === 'reset' && 'Reset Account Password'}
              </h3>
              <p className="text-xs text-slate-400">
                {customer ? `${customer.fullName} (${customer.customerId})` : 'SR Cable Vision Subscriber Database'}
              </p>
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

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'reset' ? (
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                New Password for Customer
              </label>
              <input
                type="text"
                required
                placeholder="Enter new account password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Default reset password suggestion: <strong className="font-mono text-sky-500">srvision123</strong>
              </p>
            </div>
          ) : mode === 'transfer' ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  New Area Location *
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="Anna Nagar">Anna Nagar</option>
                  <option value="KK Nagar">KK Nagar</option>
                  <option value="T Nagar">T Nagar</option>
                  <option value="Velachery">Velachery</option>
                  <option value="Tambaram">Tambaram</option>
                  <option value="Adyar">Adyar</option>
                  <option value="Mylapore">Mylapore</option>
                  <option value="Mogappair">Mogappair</option>
                  <option value="Chromepet">Chromepet</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  New Installation Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={installationAddress}
                  onChange={(e) => setInstallationAddress(e.target.value)}
                  placeholder="New door number and street address"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Customer Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit phone"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Area Zone *
                  </label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="Anna Nagar">Anna Nagar</option>
                    <option value="KK Nagar">KK Nagar</option>
                    <option value="T Nagar">T Nagar</option>
                    <option value="Velachery">Velachery</option>
                    <option value="Tambaram">Tambaram</option>
                    <option value="Adyar">Adyar</option>
                    <option value="Mylapore">Mylapore</option>
                    <option value="Mogappair">Mogappair</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    Assigned Plan
                  </label>
                  <select
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} - ₹{p.price}/mo
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Full Street Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Door number, building, street address"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Account Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CustomerStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Expired">Expired</option>
                    <option value="Pending">Pending Setup</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Outstanding Balance (₹)
                  </label>
                  <input
                    type="number"
                    value={outstandingBalance}
                    onChange={(e) => setOutstandingBalance(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div className="pt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <div>
              {mode === 'edit' && customer && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    if (onDelete) {
                      onDelete(customer);
                      onClose();
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-bold text-xs flex items-center space-x-1.5 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Customer Account</span>
                </button>
              )}
            </div>
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-500/20 flex items-center space-x-1.5"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
