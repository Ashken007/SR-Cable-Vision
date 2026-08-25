import {
  AdminProfile,
  Customer,
  Plan,
  Payment,
  Complaint,
  NotificationItem,
  RenewalRequest,
  AuditLog,
  UserRole
} from '../types';
import {
  INITIAL_ADMIN,
  INITIAL_PLANS,
  INITIAL_CUSTOMERS,
  INITIAL_PAYMENTS,
  INITIAL_COMPLAINTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RENEWALS,
  INITIAL_AUDIT_LOGS
} from '../data/initialData';
import { broadcastRealtimeSync } from '../services/connectionRequestService';

const STORAGE_KEYS = {
  ADMIN: 'srcablevision_admin',
  PLANS: 'srcablevision_plans',
  CUSTOMERS: 'srcablevision_customers',
  PAYMENTS: 'srcablevision_payments',
  COMPLAINTS: 'srcablevision_complaints',
  NOTIFICATIONS: 'srcablevision_notifications',
  RENEWALS: 'srcablevision_renewals',
  AUDIT_LOGS: 'srcablevision_audit_logs',
  CURRENT_USER: 'srcablevision_current_user',
  THEME: 'srcablevision_theme',
};

// Event emitter for reactive React state binding
type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeToStore(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyStoreChange() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (e) {
      console.warn('[Storage Listener Error]:', e);
    }
  });
}

// Cross-tab synchronization in same browser
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key && Object.values(STORAGE_KEYS).includes(e.key)) {
      notifyStoreChange();
    }
  });
}

let globalSeq = 0;
function uniqueId(prefix: string): string {
  globalSeq = (globalSeq + 1) % 10000;
  return `${prefix}-${Date.now()}-${globalSeq}-${Math.random().toString(36).substring(2, 7)}`;
}

// Helper to get from storage or seed
function getItem<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (err) {
    console.error(`Error reading ${key} from storage:`, err);
    return defaultValue;
  }
}

function setItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    notifyStoreChange();
  } catch (err) {
    console.error(`Error writing ${key} to storage:`, err);
  }
}

export function initStorage() {
  if (typeof window === 'undefined') return;
  
  if (!localStorage.getItem(STORAGE_KEYS.ADMIN)) {
    setItem(STORAGE_KEYS.ADMIN, INITIAL_ADMIN);
  }
  if (!localStorage.getItem(STORAGE_KEYS.PLANS)) {
    setItem(STORAGE_KEYS.PLANS, INITIAL_PLANS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
    setItem(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.PAYMENTS)) {
    setItem(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENTS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.COMPLAINTS)) {
    setItem(STORAGE_KEYS.COMPLAINTS, INITIAL_COMPLAINTS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) {
    setItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.RENEWALS)) {
    setItem(STORAGE_KEYS.RENEWALS, INITIAL_RENEWALS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS)) {
    setItem(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
  }
}

// Data Accessors
export const Storage = {
  subscribe: subscribeToStore,

  // Admin
  getAdmin: (): AdminProfile => getItem(STORAGE_KEYS.ADMIN, INITIAL_ADMIN),
  updateAdmin: (data: Partial<AdminProfile>) => {
    const current = Storage.getAdmin();
    const updated = { ...current, ...data };
    setItem(STORAGE_KEYS.ADMIN, updated);
    Storage.addAuditLog('Admin Profile Updated', `Admin updated email/phone info.`);
    return updated;
  },

  // Current Auth Session
  getCurrentUser: (): { role: UserRole; data: AdminProfile | Customer } | null => {
    return getItem(STORAGE_KEYS.CURRENT_USER, null);
  },
  setCurrentUser: (user: { role: UserRole; data: AdminProfile | Customer } | null) => {
    setItem(STORAGE_KEYS.CURRENT_USER, user);
  },

  // Direct collection setters used by real-time sync engine
  directSetComplaints: (complaints: Complaint[]) => {
    setItem(STORAGE_KEYS.COMPLAINTS, complaints);
  },
  directSetPayments: (payments: Payment[]) => {
    setItem(STORAGE_KEYS.PAYMENTS, payments);
  },
  directSetPlans: (plans: Plan[]) => {
    setItem(STORAGE_KEYS.PLANS, plans);
  },
  directSetRenewals: (renewals: RenewalRequest[]) => {
    setItem(STORAGE_KEYS.RENEWALS, renewals);
  },
  directSetNotifications: (notifications: NotificationItem[]) => {
    setItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
  },

  // Customers
  getCustomers: (): Customer[] => getItem(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS),
  getCustomerById: (id: string): Customer | undefined => {
    return Storage.getCustomers().find((c) => c.id === id || c.customerId === id || c.mobile === id);
  },
  upsertCustomer: (customer: Customer, suppressBroadcast = false): Customer => {
    const customers = Storage.getCustomers();
    const existingIndex = customers.findIndex(
      (c) =>
        c.id === customer.id ||
        (c.customerId && customer.customerId && c.customerId === customer.customerId) ||
        (c.mobile && customer.mobile && c.mobile === customer.mobile)
    );

    let nextCustomers: Customer[];
    if (existingIndex >= 0) {
      const updated = { ...customers[existingIndex], ...customer };
      nextCustomers = [...customers];
      nextCustomers[existingIndex] = updated;
    } else {
      nextCustomers = [customer, ...customers];
    }
    setItem(STORAGE_KEYS.CUSTOMERS, nextCustomers);

    if (!suppressBroadcast) {
      broadcastRealtimeSync('UPSERT', 'customers', customer);
    }
    return customer;
  },
  addCustomer: (newCustData: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>, suppressBroadcast = false): Customer => {
    const customers = Storage.getCustomers();
    const now = new Date().toISOString();
    const newCustomer: Customer = {
      ...newCustData,
      id: uniqueId('cust'),
      createdAt: now,
      updatedAt: now,
    };
    setItem(STORAGE_KEYS.CUSTOMERS, [newCustomer, ...customers]);

    // Also add notification
    Storage.addNotification({
      targetRole: 'admin',
      title: 'New Customer Registered',
      message: `${newCustomer.fullName} (${newCustomer.customerId}) registered in ${newCustomer.area}.`,
      type: 'Customer Registered',
      isRead: false,
      link: `/admin/customers`,
    });

    Storage.addAuditLog('New Customer Created', `Customer ${newCustomer.fullName} (${newCustomer.customerId}) added.`);

    if (!suppressBroadcast) {
      broadcastRealtimeSync('UPSERT', 'customers', newCustomer);
    }
    return newCustomer;
  },
  updateCustomer: (id: string, updates: Partial<Customer>, suppressBroadcast = false): Customer | null => {
    const customers = Storage.getCustomers();
    let updatedCust: Customer | null = null;
    const nextCustomers = customers.map((c) => {
      if (c.id === id || c.customerId === id || c.mobile === id) {
        updatedCust = { ...c, ...updates, updatedAt: new Date().toISOString() };
        return updatedCust;
      }
      return c;
    });
    if (updatedCust) {
      setItem(STORAGE_KEYS.CUSTOMERS, nextCustomers);
      Storage.addAuditLog('Customer Updated', `Updated details for customer ${updatedCust.fullName}`);

      if (!suppressBroadcast) {
        broadcastRealtimeSync('UPSERT', 'customers', updatedCust);
      }
    }
    return updatedCust;
  },
  deleteCustomer: (id: string, suppressBroadcast = false) => {
    const customers = Storage.getCustomers();
    const target = customers.find((c) => c.id === id || c.customerId === id);
    const nextCustomers = customers.filter((c) => c.id !== id && c.customerId !== id);
    setItem(STORAGE_KEYS.CUSTOMERS, nextCustomers);
    if (target) {
      Storage.addAuditLog('Customer Deleted', `Deleted customer ${target.fullName} (${target.customerId})`);
    }

    if (!suppressBroadcast) {
      broadcastRealtimeSync('DELETE', 'customers', null, id);
    }
  },

  // Plans
  getPlans: (): Plan[] => getItem(STORAGE_KEYS.PLANS, INITIAL_PLANS),
  getPlanById: (id: string): Plan | undefined => {
    return Storage.getPlans().find((p) => p.id === id);
  },
  addPlan: (planData: Omit<Plan, 'id'>): Plan => {
    const plans = Storage.getPlans();
    const newPlan: Plan = {
      ...planData,
      id: uniqueId('plan'),
    };
    setItem(STORAGE_KEYS.PLANS, [...plans, newPlan]);
    Storage.addAuditLog('Plan Added', `Added new plan "${newPlan.name}" (₹${newPlan.price})`);
    broadcastRealtimeSync('ADD', 'plans', newPlan);
    return newPlan;
  },
  updatePlan: (id: string, updates: Partial<Plan>): Plan | null => {
    const plans = Storage.getPlans();
    let updatedPlan: Plan | null = null;
    const nextPlans = plans.map((p) => {
      if (p.id === id) {
        updatedPlan = { ...p, ...updates };
        return updatedPlan;
      }
      return p;
    });
    if (updatedPlan) {
      setItem(STORAGE_KEYS.PLANS, nextPlans);
      Storage.addAuditLog('Plan Updated', `Updated plan ${updatedPlan.name}`);
      broadcastRealtimeSync('UPDATE', 'plans', updatedPlan);
    }
    return updatedPlan;
  },
  deletePlan: (id: string) => {
    const plans = Storage.getPlans();
    const target = plans.find((p) => p.id === id);
    setItem(STORAGE_KEYS.PLANS, plans.filter((p) => p.id !== id));
    if (target) {
      Storage.addAuditLog('Plan Deleted', `Deleted plan ${target.name}`);
    }
    broadcastRealtimeSync('DELETE', 'plans', null, id);
  },

  // Payments
  getPayments: (): Payment[] => getItem(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENTS),
  addPayment: (payData: Omit<Payment, 'id' | 'invoiceNo' | 'paidAt'>): Payment => {
    const payments = Storage.getPayments();
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randSeq = Math.floor(1000 + Math.random() * 9000);
    const invoiceNo = `INV-${dateStr}-${randSeq}`;
    
    const newPayment: Payment = {
      ...payData,
      id: uniqueId('pay'),
      invoiceNo,
      paidAt: now.toISOString(),
    };

    setItem(STORAGE_KEYS.PAYMENTS, [newPayment, ...payments]);

    // Update customer plan dates & outstanding balance if payment successful
    if (newPayment.paymentStatus === 'Success') {
      const customer = Storage.getCustomerById(newPayment.customerId);
      if (customer) {
        const plan = Storage.getPlanById(newPayment.planId);
        const validityMonths = plan ? plan.validityMonths : 1;
        const startDate = new Date();
        const expiryDate = new Date();
        expiryDate.setMonth(expiryDate.getMonth() + validityMonths);

        Storage.updateCustomer(customer.id, {
          planId: newPayment.planId,
          planName: newPayment.planName,
          planPrice: newPayment.amount,
          planValidityMonths: validityMonths,
          planStartDate: startDate.toISOString().split('T')[0],
          planExpiryDate: expiryDate.toISOString().split('T')[0],
          status: 'Active',
          outstandingBalance: 0,
        });

        // Notify customer and admin
        Storage.addNotification({
          userId: customer.id,
          targetRole: 'customer',
          title: 'Payment Successful & Plan Activated',
          message: `Your payment of ₹${newPayment.amount} for ${newPayment.planName} was successful. Invoice: ${newPayment.invoiceNo}`,
          type: 'Payment Success',
          isRead: false,
        });

        Storage.addNotification({
          targetRole: 'admin',
          title: 'New Payment Received',
          message: `Received ₹${newPayment.amount} from ${customer.fullName} (${customer.customerId}) via ${newPayment.paymentMethod}.`,
          type: 'Payment Success',
          isRead: false,
        });
      }
    }

    Storage.addAuditLog('Payment Recorded', `Recorded payment ${invoiceNo} for ₹${newPayment.amount}`);
    broadcastRealtimeSync('ADD', 'payments', newPayment);
    return newPayment;
  },

  // Complaints
  getComplaints: (): Complaint[] => getItem(STORAGE_KEYS.COMPLAINTS, INITIAL_COMPLAINTS),
  addComplaint: (cData: Omit<Complaint, 'id' | 'ticketNo' | 'createdAt' | 'updatedAt' | 'timeline'>): Complaint => {
    const complaints = Storage.getComplaints();
    const now = new Date().toISOString();
    const ticketNo = `TCK-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newComplaint: Complaint = {
      ...cData,
      id: uniqueId('cmp'),
      ticketNo,
      timeline: [
        {
          id: uniqueId('tl'),
          action: 'Complaint Raised',
          author: cData.customerName,
          timestamp: now,
          note: 'Ticket registered via Customer Portal',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setItem(STORAGE_KEYS.COMPLAINTS, [newComplaint, ...complaints]);

    // Admin Notification
    Storage.addNotification({
      targetRole: 'admin',
      title: 'New Complaint Raised',
      message: `[${newComplaint.priority}] ${newComplaint.customerName} (${newComplaint.area}): ${newComplaint.subject}`,
      type: 'Complaint Raised',
      isRead: false,
    });

    Storage.addAuditLog('Complaint Raised', `Ticket ${ticketNo} created by ${newComplaint.customerName}`);
    broadcastRealtimeSync('ADD', 'complaints', newComplaint);
    return newComplaint;
  },
  updateComplaint: (id: string, updates: Partial<Complaint>, note?: string, author: string = 'Admin'): Complaint | null => {
    const complaints = Storage.getComplaints();
    let updatedCmp: Complaint | null = null;
    const now = new Date().toISOString();

    const nextComplaints = complaints.map((c) => {
      if (c.id === id || c.ticketNo === id) {
        const newTimeline = [...c.timeline];
        if (updates.status && updates.status !== c.status) {
          newTimeline.push({
            id: uniqueId('tl'),
            action: `Status changed to ${updates.status}`,
            author,
            timestamp: now,
            note: note || updates.adminReply || `Status updated to ${updates.status}`,
          });
        } else if (note) {
          newTimeline.push({
            id: uniqueId('tl'),
            action: 'Updated',
            author,
            timestamp: now,
            note,
          });
        }

        updatedCmp = {
          ...c,
          ...updates,
          timeline: newTimeline,
          updatedAt: now,
        };
        return updatedCmp;
      }
      return c;
    });

    if (updatedCmp) {
      setItem(STORAGE_KEYS.COMPLAINTS, nextComplaints);
      const cmp = updatedCmp as Complaint;

      // Customer Notification
      Storage.addNotification({
        userId: cmp.customerId,
        targetRole: 'customer',
        title: `Ticket ${cmp.ticketNo} Update`,
        message: `Your ticket status is now ${cmp.status}. ${cmp.adminReply ? `Reply: "${cmp.adminReply}"` : ''}`,
        type: cmp.status === 'Closed' || cmp.status === 'Resolved' ? 'Complaint Closed' : 'Complaint Raised',
        isRead: false,
      });

      Storage.addAuditLog('Complaint Updated', `Updated complaint ticket ${cmp.ticketNo} status to ${cmp.status}`);
      broadcastRealtimeSync('UPDATE', 'complaints', updatedCmp);
    }
    return updatedCmp;
  },

  // Notifications
  getNotifications: (): NotificationItem[] => {
    const list: NotificationItem[] = getItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    const seen = new Set<string>();
    let modified = false;

    const sanitized = list.map((n, idx) => {
      if (!n.id || seen.has(n.id)) {
        modified = true;
        const freshId = `notif-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`;
        seen.add(freshId);
        return { ...n, id: freshId };
      }
      seen.add(n.id);
      return n;
    });

    if (modified) {
      setItem(STORAGE_KEYS.NOTIFICATIONS, sanitized);
    }
    return sanitized;
  },
  addNotification: (notifData: Omit<NotificationItem, 'id' | 'createdAt'>, suppressBroadcast = false): NotificationItem => {
    const notifications = Storage.getNotifications();
    const newNotif: NotificationItem = {
      ...notifData,
      id: uniqueId('notif'),
      createdAt: new Date().toISOString(),
    };
    setItem(STORAGE_KEYS.NOTIFICATIONS, [newNotif, ...notifications]);

    if (!suppressBroadcast) {
      broadcastRealtimeSync('ADD', 'notifications', newNotif);
    }
    return newNotif;
  },
  markNotificationAsRead: (id: string) => {
    const notifications = Storage.getNotifications();
    const updated = notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n));
    setItem(STORAGE_KEYS.NOTIFICATIONS, updated);
    broadcastRealtimeSync('UPDATE_ALL', 'notifications', updated);
  },
  markAllNotificationsAsRead: (role: UserRole, userId?: string) => {
    const notifications = Storage.getNotifications();
    const updated = notifications.map((n) => {
      if (n.targetRole === role || n.targetRole === 'all' || (userId && n.userId === userId)) {
        return { ...n, isRead: true };
      }
      return n;
    });
    setItem(STORAGE_KEYS.NOTIFICATIONS, updated);
    broadcastRealtimeSync('UPDATE_ALL', 'notifications', updated);
  },
  deleteNotification: (id: string) => {
    const notifications = Storage.getNotifications();
    const updated = notifications.filter((n) => n.id !== id);
    setItem(STORAGE_KEYS.NOTIFICATIONS, updated);
    broadcastRealtimeSync('UPDATE_ALL', 'notifications', updated);
  },

  // Renewal Requests
  getRenewals: (): RenewalRequest[] => getItem(STORAGE_KEYS.RENEWALS, INITIAL_RENEWALS),
  addRenewalRequest: (data: Omit<RenewalRequest, 'id' | 'status' | 'requestedAt'>): RenewalRequest => {
    const renewals = Storage.getRenewals();
    const newRen: RenewalRequest = {
      ...data,
      id: uniqueId('ren'),
      status: 'Pending',
      requestedAt: new Date().toISOString(),
    };
    setItem(STORAGE_KEYS.RENEWALS, [newRen, ...renewals]);

    // Admin Notification
    Storage.addNotification({
      targetRole: 'admin',
      title: 'Plan Renewal Request',
      message: `${newRen.customerName} requested renewal to plan "${newRen.requestedPlanName}" (₹${newRen.requestedPlanPrice}).`,
      type: 'Renewal Request',
      isRead: false,
    });

    broadcastRealtimeSync('ADD', 'renewals', newRen);
    return newRen;
  },
  approveRenewalRequest: (id: string) => {
    const renewals = Storage.getRenewals();
    let approved: RenewalRequest | null = null;
    const now = new Date().toISOString();

    const nextRenewals = renewals.map((r) => {
      if (r.id === id) {
        approved = { ...r, status: 'Approved', approvedAt: now };
        return approved;
      }
      return r;
    });

    if (approved) {
      setItem(STORAGE_KEYS.RENEWALS, nextRenewals);
      const req = approved as RenewalRequest;

      // Customer Notification
      Storage.addNotification({
        userId: req.customerId,
        targetRole: 'customer',
        title: 'Renewal Request Approved',
        message: `Your renewal request for "${req.requestedPlanName}" has been approved! Please proceed with payment.`,
        type: 'Renewal Approved',
        isRead: false,
      });

      Storage.addAuditLog('Renewal Approved', `Approved plan renewal request for ${req.customerName}`);
      broadcastRealtimeSync('UPDATE', 'renewals', approved);
    }
  },

  // Audit Logs
  getAuditLogs: (): AuditLog[] => getItem(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS),
  addAuditLog: (action: string, details: string, actor: string = 'System / Admin', role: UserRole = 'admin') => {
    const logs = Storage.getAuditLogs();
    const newLog: AuditLog = {
      id: uniqueId('log'),
      actor,
      role,
      action,
      details,
      timestamp: new Date().toISOString(),
    };
    setItem(STORAGE_KEYS.AUDIT_LOGS, [newLog, ...logs.slice(0, 99)]);
  },

  // Reset/Seed Database helper
  resetToDefaultSeed: () => {
    setItem(STORAGE_KEYS.ADMIN, INITIAL_ADMIN);
    setItem(STORAGE_KEYS.PLANS, INITIAL_PLANS);
    setItem(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    setItem(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENTS);
    setItem(STORAGE_KEYS.COMPLAINTS, INITIAL_COMPLAINTS);
    setItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    setItem(STORAGE_KEYS.RENEWALS, INITIAL_RENEWALS);
    setItem(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
    Storage.addAuditLog('Database Reset', 'System restored to initial production seed dataset.');
  },
};
