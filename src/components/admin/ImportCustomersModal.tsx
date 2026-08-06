import React, { useState } from 'react';
import { X, Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle, Clipboard } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Storage } from '../../lib/storage';

interface ImportCustomersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportDone: () => void;
}

export const ImportCustomersModal: React.FC<ImportCustomersModalProps> = ({
  isOpen,
  onClose,
  onImportDone,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [pasteText, setPasteText] = useState('');
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [importedCount, setImportedCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleDownloadSample = () => {
    const sampleData = [
      {
        'Full Name': 'Venkatesh S',
        'Mobile': '9840991122',
        'Email': 'venkat.s@gmail.com',
        'Address': '12 Canal Bank Road',
        'Area': 'Mylapore',
        'Pincode': '600004',
        'Connection Type': 'Cable TV',
        'Plan Price': 350,
      },
      {
        'Full Name': 'Sundar Raman',
        'Mobile': '9790112233',
        'Email': 'sundar.r@yahoo.com',
        'Address': '45 2nd Main Road',
        'Area': 'Velachery',
        'Pincode': '600042',
        'Connection Type': 'Combo (Cable + Broadband)',
        'Plan Price': 699,
      },
      {
        'Full Name': 'Kavitha M',
        'Mobile': '9176882211',
        'Email': 'kavitha.m@gmail.com',
        'Address': '8 Usman Road',
        'Area': 'T Nagar',
        'Pincode': '600017',
        'Connection Type': 'High-Speed Broadband',
        'Plan Price': 599,
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Subscribers');
    XLSX.writeFile(workbook, 'SR_Cable_Vision_Customer_Import_Template.xlsx');
  };

  const processJsonRows = (data: any[]) => {
    setError('');
    if (!data || data.length === 0) {
      setError('No customer records found in the uploaded spreadsheet.');
      return;
    }

    const cleanedRows = data.map((row) => {
      // Flexible key lookup
      const getKey = (keys: string[]) => {
        for (const k of Object.keys(row)) {
          const lower = k.trim().toLowerCase();
          if (keys.some((target) => lower.includes(target))) {
            return row[k];
          }
        }
        return '';
      };

      const fullName =
        getKey(['full name', 'fullname', 'customer name', 'subscriber name', 'name']) || 'Subscriber';
      const mobile = String(
        getKey(['mobile', 'phone', 'contact', 'cell', 'number']) || '9876543210'
      ).replace(/\D/g, '');
      const email = getKey(['email', 'mail']) || (mobile ? `${mobile}@srcablevision.com` : 'subscriber@srcablevision.com');
      const address = getKey(['address', 'street', 'location']) || 'Chennai';
      const area = getKey(['area', 'locality', 'zone']) || 'Anna Nagar';
      const pincode = String(getKey(['pincode', 'pin', 'zip', 'postal']) || '600040');
      const connectionType = getKey(['connection', 'type', 'service']) || 'Cable TV';
      const priceVal = getKey(['price', 'amount', 'rate', 'cost']);
      const price = Number(priceVal) || 350;

      return {
        fullName: String(fullName).trim(),
        mobile: mobile.slice(0, 10),
        email: String(email).trim(),
        address: String(address).trim(),
        area: String(area).trim(),
        pincode: String(pincode).trim(),
        connectionType: String(connectionType).trim(),
        price,
      };
    });

    const validRows = cleanedRows.filter((r) => r.fullName && r.mobile);
    if (validRows.length === 0) {
      setError('Could not parse valid customer rows. Please check column headers.');
      return;
    }

    setParsedRows(validRows);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const arrayBuffer = evt.target?.result as ArrayBuffer;
          const workbook = XLSX.read(arrayBuffer, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const json = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
          processJsonRows(json);
        } catch (err) {
          setError('Failed to parse Excel/CSV file. Please ensure it is a valid .xlsx, .xls, or .csv file.');
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const handlePasteParse = () => {
    if (!pasteText.trim()) {
      setError('Please paste spreadsheet table content or tab-separated text.');
      return;
    }
    try {
      const workbook = XLSX.read(pasteText, { type: 'string' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
      processJsonRows(json);
    } catch (err) {
      setError('Unable to parse pasted content. Copy rows directly from Excel or Google Sheets and paste here.');
    }
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) {
      setError('No valid customer rows found to import.');
      return;
    }

    let count = 0;
    const plans = Storage.getPlans();
    const defaultPlan = plans[0] || { id: 'p1', name: 'Standard HD Digital Cable', price: 350 };

    parsedRows.forEach((row, idx) => {
      const randNum = Math.floor(1000 + Math.random() * 9000);
      const customerId = `SRCV-2026-${randNum + idx}`;
      const stbId = `STB-${Math.floor(900000 + Math.random() * 900000)}`;

      const startDate = new Date().toISOString().split('T')[0];
      const expDate = new Date();
      expDate.setMonth(expDate.getMonth() + 1);

      Storage.addCustomer({
        customerId,
        stbId,
        fullName: row.fullName,
        email: row.email,
        mobile: row.mobile,
        address: row.address,
        area: row.area,
        pincode: row.pincode,
        installationAddress: `${row.address}, ${row.area}`,
        connectionType: (row.connectionType as any) || 'Cable TV',
        planId: defaultPlan.id,
        planName: defaultPlan.name,
        planPrice: row.price || defaultPlan.price,
        planValidityMonths: 1,
        planStartDate: startDate,
        planExpiryDate: expDate.toISOString().split('T')[0],
        status: 'Active',
        outstandingBalance: 0,
        password: 'customer123',
      });
      count++;
    });

    setImportedCount(count);
    setTimeout(() => {
      onImportDone();
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-slate-900 px-6 py-5 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Import Excel / CSV Customers</h3>
              <p className="text-xs text-slate-400">Bulk import subscriber spreadsheet records</p>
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

        <div className="p-6 space-y-4">
          {/* Tab Switcher */}
          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('upload');
                setError('');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                activeTab === 'upload'
                  ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Excel / CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('paste');
                setError('');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                activeTab === 'paste'
                  ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Clipboard className="w-3.5 h-3.5" />
              <span>Paste Excel Table</span>
            </button>
          </div>

          <div className="flex justify-between items-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Supported Headers</div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Full Name, Mobile, Email, Address, Area, Pincode, Connection Type, Plan Price
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="px-3 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 font-bold text-xs flex items-center space-x-1 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample .xlsx</span>
            </button>
          </div>

          {activeTab === 'upload' ? (
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">
                Upload Excel Sheet (.xlsx, .xls, .csv)
              </label>
              <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 rounded-2xl cursor-pointer bg-slate-50 dark:bg-slate-800/40 text-center transition-colors">
                <Upload className="w-8 h-8 text-sky-500 mb-2" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {fileName ? `Selected: ${fileName}` : 'Click to browse or drag Excel / CSV file here'}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  Supports Microsoft Excel (.xlsx, .xls) and CSV files
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                Paste copied Excel rows here:
              </label>
              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Full Name\tMobile\tEmail\tAddress\tArea\tPincode\nRamesh Kumar\t9840123456\tramesh@gmail.com\t10 1st St\tAnna Nagar\t600040`}
                className="w-full p-3 text-xs font-mono rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handlePasteParse}
                className="mt-2 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
              >
                Parse Pasted Text
              </button>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {importedCount !== null ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center flex items-center justify-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>Successfully imported {importedCount} new subscribers!</span>
            </div>
          ) : (
            parsedRows.length > 0 && (
              <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs">
                <p className="font-bold">Ready to import {parsedRows.length} customer records:</p>
                <ul className="mt-1 space-y-0.5 max-h-24 overflow-y-auto text-[11px] text-slate-300">
                  {parsedRows.slice(0, 5).map((r, i) => (
                    <li key={i}>
                      • {r.fullName} ({r.mobile}) - {r.area} [{r.connectionType}]
                    </li>
                  ))}
                  {parsedRows.length > 5 && <li>... and {parsedRows.length - 5} more</li>}
                </ul>
              </div>
            )
          )}

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={parsedRows.length === 0 || importedCount !== null}
              className="px-6 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all"
            >
              Confirm Import
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

