import React, { useState, useEffect } from 'react';
import {
  MessageSquareWarning,
  Search,
  Filter,
  UserCheck,
  Send,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileImage,
  ChevronRight
} from 'lucide-react';
import { Storage } from '../../lib/storage';
import { Complaint, ComplaintStatus, ComplaintPriority } from '../../types';

interface ComplaintManagementPageProps {
  initialFilter?: string;
}

export const ComplaintManagementPage: React.FC<ComplaintManagementPageProps> = ({ initialFilter }) => {
  const [complaints, setComplaints] = useState<Complaint[]>(() => Storage.getComplaints());
  const [selectedStatus, setSelectedStatus] = useState<string>(initialFilter || 'all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [activeTicket, setActiveTicket] = useState<Complaint | null>(null);
  const [technicianName, setTechnicianName] = useState('Technician Selvam');
  const [adminReplyText, setAdminReplyText] = useState('');
  const [updateStatusVal, setUpdateStatusVal] = useState<ComplaintStatus>('In Progress');

  const refreshData = () => {
    const data = Storage.getComplaints();
    setComplaints(data);
    if (activeTicket) {
      const refreshedTicket = data.find((c) => c.id === activeTicket.id);
      if (refreshedTicket) setActiveTicket(refreshedTicket);
    }
  };

  useEffect(() => {
    const unsub = Storage.subscribe(() => {
      refreshData();
    });
    return unsub;
  }, [activeTicket?.id]);

  const handleUpdateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;

    Storage.updateComplaint(
      activeTicket.id,
      {
        status: updateStatusVal,
        assignedTechnician: technicianName,
        adminReply: adminReplyText || activeTicket.adminReply,
      },
      adminReplyText ? `Admin Reply: "${adminReplyText}" (Technician: ${technicianName})` : `Assigned to ${technicianName}`,
      'Kiruba Jini R (Admin)'
    );

    setAdminReplyText('');
    refreshData();
  };

  // Filter Logic
  const filtered = complaints.filter((c) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      c.ticketNo.toLowerCase().includes(term) ||
      c.customerName.toLowerCase().includes(term) ||
      c.subject.toLowerCase().includes(term) ||
      c.stbId.toLowerCase().includes(term) ||
      c.area.toLowerCase().includes(term);

    const matchesStatus =
      selectedStatus === 'all' ||
      (selectedStatus === 'open' && (c.status === 'Open' || c.status === 'Pending' || c.status === 'In Progress')) ||
      c.status.toLowerCase() === selectedStatus.toLowerCase();

    const matchesPriority = selectedPriority === 'all' || c.priority.toLowerCase() === selectedPriority.toLowerCase();

    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <MessageSquareWarning className="w-5 h-5 text-rose-500" />
            <h3 className="font-black text-lg text-slate-900 dark:text-white">Subscriber Complaint Ticket System</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time ticket tracking, technician assignment, and SLA timeline
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {['all', 'open', 'resolved', 'closed'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSelectedStatus(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold capitalize transition-all ${
                selectedStatus === s
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s === 'open' ? 'Active / Open' : s}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar & Priority Filter */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search Ticket No, Customer Name, STB ID, Subject..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>

        <select
          value={selectedPriority}
          onChange={(e) => setSelectedPriority(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-sky-500 focus:outline-none"
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {/* Layout Grid: Ticket List + Selected Ticket Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket Feed List */}
        <div className="lg:col-span-1 space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
              No complaint tickets match search parameters.
            </div>
          ) : (
            filtered.map((cmp) => {
              const isSelected = activeTicket?.id === cmp.id;
              return (
                <div
                  key={cmp.id}
                  onClick={() => {
                    setActiveTicket(cmp);
                    setTechnicianName(cmp.assignedTechnician || 'Technician Selvam');
                    setUpdateStatusVal(cmp.status);
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer shadow-xs ${
                    isSelected
                      ? 'border-sky-500 bg-sky-500/10 dark:bg-sky-950/30 ring-2 ring-sky-500/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                      {cmp.ticketNo}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase ${
                        cmp.priority === 'Urgent'
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                          : cmp.priority === 'High'
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {cmp.priority}
                    </span>
                  </div>

                  <h5 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">
                    {cmp.subject}
                  </h5>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {cmp.customerName} • {cmp.area} ({cmp.stbId})
                  </p>

                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 font-mono">
                      {new Date(cmp.createdAt).toLocaleDateString()}
                    </span>
                    <span className="font-extrabold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {cmp.status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Ticket Action & Timeline Workspace */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          {activeTicket ? (
            <div className="space-y-6">
              {/* Ticket Summary Bar */}
              <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-sm font-black text-sky-600 dark:text-sky-400">
                      {activeTicket.ticketNo}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                      {activeTicket.status}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white mt-1">
                    {activeTicket.subject}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Category: <strong>{activeTicket.category}</strong> • Zone: <strong>{activeTicket.area}</strong>
                  </p>
                </div>

                <div className="text-right text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-200">{activeTicket.customerName}</div>
                  <div className="text-slate-400 font-mono">+91 {activeTicket.mobile}</div>
                  <div className="text-amber-500 font-mono text-[11px] font-bold mt-0.5">{activeTicket.stbId}</div>
                </div>
              </div>

              {/* Description & Attachments */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block text-[10px]">
                  Subscriber Statement / Problem Description:
                </span>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-sans">
                  "{activeTicket.description}"
                </p>
              </div>

              {/* Update & Assign Technician Form */}
              <form onSubmit={handleUpdateTicket} className="p-4 rounded-2xl bg-slate-900 text-white space-y-4 border border-slate-800">
                <h4 className="font-extrabold text-xs text-sky-400 uppercase tracking-wider">
                  Dispatch Technician & Send Admin Response
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Assign Technician
                    </label>
                    <select
                      value={technicianName}
                      onChange={(e) => setTechnicianName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white"
                    >
                      <option value="Technician Selvam (KK Nagar Zone)">Technician Selvam (KK Nagar)</option>
                      <option value="Technician Murugan (Anna Nagar Zone)">Technician Murugan (Anna Nagar)</option>
                      <option value="Technician Karthik (T Nagar Zone)">Technician Karthik (T Nagar)</option>
                      <option value="Headend Service Desk">Headend Service Desk</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      Update Ticket Status
                    </label>
                    <select
                      value={updateStatusVal}
                      onChange={(e) => setUpdateStatusVal(e.target.value as ComplaintStatus)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white"
                    >
                      <option value="Open">Open</option>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    Official Admin Reply to Customer
                  </label>
                  <textarea
                    rows={2}
                    value={adminReplyText}
                    onChange={(e) => setAdminReplyText(e.target.value)}
                    placeholder="Enter message that customer will view in their dashboard..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md flex items-center justify-center space-x-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Update Ticket & Notify Subscriber</span>
                </button>
              </form>

              {/* Timeline History */}
              <div>
                <h4 className="font-extrabold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
                  Ticket Activity Timeline
                </h4>
                <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-[2px] before:bg-slate-200 dark:before:bg-slate-800">
                  {activeTicket.timeline.map((entry) => (
                    <div key={entry.id} className="relative pl-8 text-xs">
                      <div className="absolute left-2 top-1 w-3 h-3 rounded-full bg-sky-500 border-2 border-white dark:border-slate-900" />
                      <div className="font-bold text-slate-900 dark:text-white">{entry.action}</div>
                      <div className="text-[10px] text-slate-400">
                        {entry.author} • {new Date(entry.timestamp).toLocaleString()}
                      </div>
                      {entry.note && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 bg-slate-50 dark:bg-slate-800/40 p-2 rounded-lg border border-slate-200 dark:border-slate-700/50">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-8 text-slate-400">
              <MessageSquareWarning className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
              <p className="font-bold text-sm text-slate-700 dark:text-slate-300">Select a Ticket from the Left Column</p>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                View problem statements, assign field technicians, update progress, and post official replies.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
