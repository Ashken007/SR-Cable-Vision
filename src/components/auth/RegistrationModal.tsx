import React, { useState } from 'react';
import { X, Check, CreditCard, ShieldCheck, Upload, ArrowRight, ArrowLeft, Tv, Wifi, Clock } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { ConnectionType, Plan, Customer } from '../../types';
import { generateInvoicePDF } from '../../services/pdfGenerator';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessLogin: (customer: Customer) => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  isOpen,
  onClose,
  onSuccessLogin,
}) => {
  const [step, setStep] = useState<number>(1);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('Anna Nagar');
  const [pincode, setPincode] = useState('600040');
  const [installationAddress, setInstallationAddress] = useState('');
  const [govIdType, setGovIdType] = useState('Aadhaar');
  const [govIdFile, setGovIdFile] = useState<string | null>(null);
  const [connectionType, setConnectionType] = useState<ConnectionType>('Combo (Cable + Broadband)');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [password, setPassword] = useState('customer123');

  const [errorMsg, setErrorMsg] = useState('');

  const [submittedData, setSubmittedData] = useState<{ customerId: string; stbId: string; planName: string; price: number } | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setSubmittedData(null);
    setStep(1);
    onClose();
  };

  const plans = Storage.getPlans().filter(
    (p) => p.status === 'Active' && (p.connectionType === connectionType || connectionType === 'Combo (Cable + Broadband)')
  );

  const availablePlans = plans.length > 0 ? plans : Storage.getPlans().filter((p) => p.status === 'Active');

  const handleGovIdUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setGovIdFile(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !mobile || !address || !area || !pincode) {
      setErrorMsg('Please fill in all personal details.');
      return;
    }
    if (mobile.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    setErrorMsg('');
    if (!installationAddress) {
      setInstallationAddress(`${address}, ${area}, Chennai - ${pincode}`);
    }
    setStep(2);
  };

  const handleNextStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStep(3);
  };

  const handleProceedToPayment = () => {
    const plan = Storage.getPlanById(selectedPlanId) || availablePlans[0];
    if (!plan) {
      setErrorMsg('Please select a plan to continue.');
      return;
    }

    // Auto generate IDs
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const customerId = `SRCV-2026-${randNum}`;
    const stbId = `STB-${Math.floor(900000 + Math.random() * 900000)}`;

    const startDate = new Date().toISOString().split('T')[0];
    const expiryDateObj = new Date();
    expiryDateObj.setMonth(expiryDateObj.getMonth() + plan.validityMonths);
    const expiryDate = expiryDateObj.toISOString().split('T')[0];

    // Create Customer Record in Storage with PENDING status awaiting Admin approval
    const createdCustomer = Storage.addCustomer({
      customerId,
      stbId,
      fullName,
      email,
      mobile,
      address,
      area,
      pincode,
      installationAddress: installationAddress || `${address}, ${area}, Chennai`,
      govIdType,
      govIdUrl: govIdFile || undefined,
      connectionType,
      planId: plan.id,
      planName: plan.name,
      planPrice: plan.price,
      planValidityMonths: plan.validityMonths,
      planStartDate: startDate,
      planExpiryDate: expiryDate,
      status: 'Pending', // PENDING ADMIN APPROVAL
      outstandingBalance: plan.price,
      password: password || 'customer123',
    });

    // Send direct notification to Admin for new connection approval
    Storage.addNotification({
      targetRole: 'admin',
      title: 'New Connection Approval Request',
      message: `New registration from ${fullName} (${mobile}) for ${connectionType} - ${plan.name} in ${area}. Pending Admin Approval.`,
      type: 'Customer Registered',
      isRead: false,
      link: '/admin/customers',
    });

    Storage.addAuditLog(
      'Connection Request Registered',
      `New connection request submitted by ${fullName} (${customerId}) for ${area}. Awaiting Admin Approval.`
    );

    setSubmittedData({
      customerId,
      stbId,
      planName: plan.name,
      price: plan.price,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-sky-600 to-blue-700 p-6 text-white flex items-center justify-between">
          <div>
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold tracking-wider uppercase mb-1">
              <span>SR Cable Vision</span>
              <span>•</span>
              <span>{submittedData ? 'Application Sent' : `Step ${step} of 3`}</span>
            </div>
            <h3 className="font-extrabold text-xl leading-tight">
              {submittedData ? 'Registration Submitted for Approval' : 'New Customer Registration'}
            </h3>
            <p className="text-xs text-sky-100 mt-1">
              {submittedData ? 'Request sent to SR Cable Vision Admin Desk' : 'Get Instant Connection Setup with Cable TV & Broadband Fiber'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedData ? (
          <div className="p-8 space-y-6 text-center">
            <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/10">
              <Clock className="w-8 h-8 animate-pulse" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                <Clock className="w-3.5 h-3.5 mr-1.5" /> PENDING ADMIN APPROVAL
              </span>
              <h4 className="text-xl font-black text-slate-900 dark:text-white">
                New Connection Request Sent!
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Thank you, <strong>{fullName}</strong>. A new connection registration request has been submitted to the SR Cable Vision administrator.
              </p>
            </div>

            {/* Registration Application Summary Box */}
            <div className="max-w-md mx-auto p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-left text-xs space-y-2.5 font-sans">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Customer ID:</span>
                <span className="font-mono text-sky-600 dark:text-sky-400 font-bold">{submittedData.customerId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400 font-medium">STB ID:</span>
                <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">{submittedData.stbId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Mobile Number:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 font-bold">+91 {mobile}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Area Zone:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{area}</span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center font-bold">
                <span className="text-slate-700 dark:text-slate-300">Requested Plan:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">{submittedData.planName} (₹{submittedData.price})</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs text-left flex items-start space-x-3 max-w-md mx-auto">
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-blue-500" />
              <div className="space-y-1">
                <p className="font-bold">What happens next?</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  1. The Admin will review and approve your connection details.<br />
                  2. A local field technician will be assigned to install your Set-Top Box / Broadband Fiber.<br />
                  3. Upon approval, your account will be activated and added to the active subscriber directory.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="px-8 py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-lg shadow-sky-500/25 transition-all"
            >
              Done / Close Window
            </button>
          </div>
        ) : (
          <>
            {/* Steps Progress Indicator */}
            <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
          <div className={`flex items-center space-x-2 ${step >= 1 ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center text-[10px]">1</span>
            <span>Personal Details</span>
          </div>
          <div className="w-8 h-[2px] bg-slate-300 dark:bg-slate-700" />
          <div className={`flex items-center space-x-2 ${step >= 2 ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center text-[10px]">2</span>
            <span>Address & ID</span>
          </div>
          <div className="w-8 h-[2px] bg-slate-300 dark:bg-slate-700" />
          <div className={`flex items-center space-x-2 ${step >= 3 ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-slate-400'}`}>
            <span className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center text-[10px]">3</span>
            <span>Select Plan & Pay</span>
          </div>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6">
          {step === 1 && (
            <form onSubmit={handleNextStep1} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kiruba Jini R"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. user@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Mobile Number (SMS OTP Login) *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Account Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Choose account password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Area / Location *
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
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="600040"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Residential Street Address *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Door No, Street Name, Building Name"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-lg shadow-sky-500/20 flex items-center space-x-2 transition-all"
                >
                  <span>Continue to Step 2</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleNextStep2} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Installation Address (Where Set-Top Box / Fiber Router will be setup)
                </label>
                <textarea
                  rows={2}
                  value={installationAddress}
                  onChange={(e) => setInstallationAddress(e.target.value)}
                  placeholder="Same as residential address"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Government ID Proof Type
                  </label>
                  <select
                    value={govIdType}
                    onChange={(e) => setGovIdType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="Aadhaar">Aadhaar Card</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Driving License">Driving License</option>
                    <option value="PAN Card">PAN Card</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Upload Govt ID Copy (Optional)
                  </label>
                  <label className="flex items-center justify-center px-3.5 py-2 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 rounded-xl cursor-pointer bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-600 dark:text-slate-300">
                    <Upload className="w-4 h-4 mr-2 text-sky-500" />
                    <span>{govIdFile ? 'File Uploaded ✓' : 'Choose File (JPG/PNG)'}</span>
                    <input type="file" accept="image/*" onChange={handleGovIdUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">
                  Select Desired Connection Type *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { type: 'Cable TV' as ConnectionType, icon: Tv, desc: 'Digital HD Cable' },
                    { type: 'High-Speed Broadband' as ConnectionType, icon: Wifi, desc: 'Unlimited Fiber' },
                    { type: 'Combo (Cable + Broadband)' as ConnectionType, icon: ShieldCheck, desc: 'Cable + Fiber Saver' },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isSelected = connectionType === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setConnectionType(item.type)}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? 'border-sky-500 bg-sky-500/10 text-sky-900 dark:text-sky-300 ring-2 ring-sky-500/30'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Icon className={`w-5 h-5 mb-1 ${isSelected ? 'text-sky-500' : 'text-slate-400'}`} />
                        <div className="font-bold text-xs">{item.type}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{item.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center space-x-1"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-lg shadow-sky-500/20 flex items-center space-x-2 transition-all"
                >
                  <span>Select Plan & Pay</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                Choose Subscription Plan for {connectionType}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto p-1">
                {availablePlans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id || (!selectedPlanId && plan.popular);
                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-sky-500 bg-sky-500/10 dark:bg-sky-950/30 ring-2 ring-sky-500/40'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                          {plan.name}
                        </span>
                        <span className="text-sm font-black text-sky-600 dark:text-sky-400">
                          ₹{plan.price}
                          <span className="text-[10px] text-slate-400 font-normal">/{plan.validityMonths}m</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                        {plan.description}
                      </p>
                      {plan.internetSpeed && (
                        <div className="mt-2 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          ⚡ Speed: {plan.internetSpeed}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Summary Card */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white text-xs space-y-2 border border-slate-800">
                <div className="flex justify-between items-center text-slate-400">
                  <span>Auto-Generated Customer ID:</span>
                  <span className="font-mono text-sky-400 font-bold">SRCV-2026-AUTO</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span>Auto-Generated STB ID:</span>
                  <span className="font-mono text-amber-400 font-bold">STB-AUTO</span>
                </div>
                <div className="border-t border-slate-800 pt-2 flex justify-between items-center font-bold text-sm">
                  <span>Subscription Amount:</span>
                  <span className="text-emerald-400 font-extrabold">
                    ₹{(Storage.getPlanById(selectedPlanId) || availablePlans[0])?.price || 350}
                  </span>
                </div>
              </div>

              {/* Placeholder Message */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-start space-x-2.5 text-xs">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-xs">Payment Gateway Integration Pending</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Registration will be processed and activated. Collection will be handled by local technician.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center space-x-1"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-500/25 flex items-center space-x-2 transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>Submit for Admin Approval</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </>
    )}
  </div>
</div>
  );
};
