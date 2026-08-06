import React, { useState } from 'react';
import { X, MessageSquareWarning, Send, Paperclip } from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Customer, ComplaintCategory, ComplaintPriority } from '../../types';

interface RaiseComplaintModalProps {
  isOpen: boolean;
  customer: Customer;
  onClose: () => void;
  onComplaintRaised: () => void;
}

export const RaiseComplaintModal: React.FC<RaiseComplaintModalProps> = ({
  isOpen,
  customer,
  onClose,
  onComplaintRaised,
}) => {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('No Signal');
  const [priority, setPriority] = useState<ComplaintPriority>('High');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        setAttachment(evt.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !description) return;

    Storage.addComplaint({
      customerId: customer.id,
      customerName: customer.fullName,
      mobile: customer.mobile,
      stbId: customer.stbId,
      area: customer.area,
      subject,
      category,
      priority,
      description,
      status: 'Open',
      attachments: attachment ? [attachment] : [],
    });

    onComplaintRaised();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        <div className="bg-slate-900 px-6 py-5 border-b border-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <MessageSquareWarning className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Raise Service Complaint Ticket</h3>
              <p className="text-xs text-slate-400">Fast-track response from SR Cable Technicians</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Prefilled STB ID:</span>
              <span className="font-mono font-bold text-amber-500">{customer.stbId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Service Zone:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{customer.area}</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Complaint Title / Subject *
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Channel glitching / No Signal on Star Vijay HD"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="No Signal">No Signal / Black Screen</option>
                <option value="STB Issue">Set Top Box / Remote Fault</option>
                <option value="Broadband Down">Broadband Slow / Down</option>
                <option value="Billing">Billing / Payment Issue</option>
                <option value="New Channel Add">New Channel Addition</option>
                <option value="Relocation">Connection Relocation</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Urgency / Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent (Complete Outage)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Detailed Issue Description *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what error code appears on TV screen or broadband router light status..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              Attach TV Screen Photo (Optional)
            </label>
            <label className="flex items-center space-x-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer text-xs text-slate-600 dark:text-slate-300">
              <Paperclip className="w-4 h-4 text-sky-500" />
              <span>{attachment ? 'Photo attached' : 'Upload error photo or STB picture'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-md shadow-rose-500/20 flex items-center justify-center space-x-2"
          >
            <Send className="w-4 h-4" />
            <span>Submit Complaint Ticket</span>
          </button>
        </form>
      </div>
    </div>
  );
};
