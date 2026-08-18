export type UserRole = 'admin' | 'customer';

export type ConnectionType = 'Cable TV' | 'High-Speed Broadband' | 'Combo (Cable + Broadband)';

export type CustomerStatus = 'Active' | 'Inactive' | 'Expired' | 'Pending';

export interface Customer {
  id: string; // Database ID
  customerId: string; // e.g., SRCV-2026-1001
  stbId: string; // e.g., STB-9482701
  fullName: string;
  email: string;
  mobile: string;
  address: string;
  area: string;
  pincode: string;
  installationAddress: string;
  govIdType?: string;
  govIdUrl?: string;
  connectionType: ConnectionType;
  planId: string;
  planName: string;
  planPrice: number;
  planValidityMonths: number;
  planStartDate: string;
  planExpiryDate: string;
  status: CustomerStatus;
  outstandingBalance: number;
  createdAt: string;
  updatedAt: string;
  password?: string;
  notes?: string;
}

export interface ChannelItem {
  id?: string;
  name: string;
  lcn?: string | number;
  logo?: string;
  logoUrl?: string;
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  validityMonths: number;
  description: string;
  connectionType: ConnectionType;
  category?: string; // e.g., 'Tamil' | 'Hindi' | 'Telugu' | 'Malayalam' | 'Kannada' | 'FTA' | 'Combo' | 'Broadband'
  internetSpeed?: string; // e.g., "100 Mbps"
  channelCount?: number;
  channelList: string[]; // e.g., ["Star Vijay", "Sun TV", "Colors Tamil", "HBO HD"]
  channels?: ChannelItem[]; // Complete channel metadata with names, LCNs, and logo paths
  features: string[];
  status: 'Active' | 'Disabled';
  popular?: boolean;
}

export type PaymentMethod = 'Online Gateway' | 'UPI' | 'Card' | 'NetBanking' | 'Wallet' | 'Cash (Technician)' | 'Cheque' | 'Direct';

export type PaymentStatus = 'Success' | 'Pending' | 'Failed' | 'Refunded';

export interface Payment {
  id: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  stbId: string;
  planId: string;
  planName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionRef?: string;
  paidAt: string;
  notes?: string;
  collectedBy?: string; // Admin or Technician name
}

export type ComplaintCategory = 
  | 'No Signal'
  | 'Set Top Box Error'
  | 'Billing & Payment Issue'
  | 'Channel Missing'
  | 'Cable Wire Damaged'
  | 'Internet Slow / Down'
  | 'New Connection Setup'
  | 'Other';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type ComplaintStatus = 'Open' | 'Pending' | 'In Progress' | 'Resolved' | 'Closed';

export interface ComplaintTimelineEntry {
  id: string;
  action: string;
  author: string;
  timestamp: string;
  note?: string;
}

export interface Complaint {
  id: string;
  ticketNo: string; // e.g., TCK-2026-8801
  customerId: string;
  customerName: string;
  mobile: string;
  area: string;
  stbId: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  subject: string;
  description: string;
  imageUrl?: string;
  attachments?: string[];
  status: ComplaintStatus;
  assignedTechnician?: string;
  adminReply?: string;
  timeline: ComplaintTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId?: string; // null for admin broadcasts or admin notifications
  targetRole: 'admin' | 'customer' | 'all';
  title: string;
  message: string;
  type: 'Customer Registered' | 'Payment Success' | 'Renewal Request' | 'Complaint Raised' | 'Complaint Closed' | 'Plan Expiring' | 'Renewal Approved' | 'System Alert';
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface RenewalRequest {
  id: string;
  customerId: string;
  customerName: string;
  mobile: string;
  stbId: string;
  currentPlanName: string;
  requestedPlanId: string;
  requestedPlanName: string;
  requestedPlanPrice: number;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Completed';
  requestedAt: string;
  approvedAt?: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  role: UserRole;
  action: string;
  details: string;
  ipAddress?: string;
  timestamp: string;
}

export interface AdminProfile {
  name: string;
  email: string;
  mobile: string;
  role: 'admin';
  officeAddress: string;
  workingHours: string;
}
