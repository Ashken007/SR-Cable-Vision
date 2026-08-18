import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Storage } from '../lib/storage';
import { Customer } from '../types';

let activeRealtimeChannel: RealtimeChannel | null = null;
let isSyncInitialized = false;

/**
 * Normalizes any database row (whether snake_case or camelCase) into a valid Customer object.
 */
export function mapDbRowToCustomer(row: any): Customer {
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const now = new Date().toISOString();

  return {
    id: String(row.id || row.customer_id || row.customerId || `cust-${Date.now()}-${randNum}`),
    customerId: String(row.customer_id || row.customerId || row.id || `SRCV-2026-${randNum}`),
    stbId: String(row.stb_id || row.stbId || `STB-${Math.floor(900000 + Math.random() * 900000)}`),
    fullName: String(row.full_name || row.fullName || row.name || 'Applicant'),
    email: String(row.email || ''),
    mobile: String(row.mobile || row.phone || ''),
    address: String(row.address || ''),
    area: String(row.area || 'Anna Nagar'),
    pincode: String(row.pincode || '600040'),
    installationAddress: String(row.installation_address || row.installationAddress || row.address || ''),
    govIdType: row.gov_id_type || row.govIdType || 'Aadhaar',
    govIdUrl: row.gov_id_url || row.govIdUrl || undefined,
    connectionType: (row.connection_type || row.connectionType || 'Combo (Cable + Broadband)') as any,
    planId: String(row.plan_id || row.planId || 'scv-tamil-silver'),
    planName: String(row.plan_name || row.planName || 'SCV TAMIL SILVER'),
    planPrice: Number(row.plan_price ?? row.planPrice ?? 261.96),
    planValidityMonths: Number(row.plan_validity_months ?? row.planValidityMonths ?? 1),
    planStartDate: String(row.plan_start_date || row.planStartDate || now.split('T')[0]),
    planExpiryDate: String(row.plan_expiry_date || row.planExpiryDate || now.split('T')[0]),
    status: (row.status || 'Pending') as any,
    outstandingBalance: Number(row.outstanding_balance ?? row.outstandingBalance ?? (row.plan_price || row.planPrice || 0)),
    password: String(row.password || 'customer123'),
    notes: row.notes ? String(row.notes) : undefined,
    createdAt: String(row.created_at || row.createdAt || now),
    updatedAt: String(row.updated_at || row.updatedAt || now),
  };
}

/**
 * Maps a Customer object to a database row with standard snake_case and camelCase compatibility.
 */
export function mapCustomerToDbRow(cust: Customer): Record<string, any> {
  return {
    id: cust.id,
    customer_id: cust.customerId,
    stb_id: cust.stbId,
    full_name: cust.fullName,
    email: cust.email,
    mobile: cust.mobile,
    address: cust.address,
    area: cust.area,
    pincode: cust.pincode,
    installation_address: cust.installationAddress,
    gov_id_type: cust.govIdType || 'Aadhaar',
    gov_id_url: cust.govIdUrl || null,
    connection_type: cust.connectionType,
    plan_id: cust.planId,
    plan_name: cust.planName,
    plan_price: cust.planPrice,
    plan_validity_months: cust.planValidityMonths,
    plan_start_date: cust.planStartDate,
    plan_expiry_date: cust.planExpiryDate,
    status: cust.status,
    outstanding_balance: cust.outstandingBalance,
    password: cust.password || 'customer123',
    notes: cust.notes || null,
    created_at: cust.createdAt,
    updated_at: cust.updatedAt,
  };
}

/**
 * Handles incoming Realtime changes (INSERT, UPDATE, DELETE) from Supabase.
 */
function handleRealtimePayload(payload: any, tableName: string) {
  const { eventType, new: newRecord, old: oldRecord } = payload;
  console.log(`[Supabase Realtime] Event: ${eventType} on ${tableName}`, payload);

  if (eventType === 'INSERT' && newRecord) {
    const customer = mapDbRowToCustomer(newRecord);
    
    // Check if we already have this customer
    const existing = Storage.getCustomers().find(
      (c) => c.id === customer.id || c.customerId === customer.customerId
    );

    // Upsert customer into storage
    Storage.upsertCustomer(customer);

    // If it's a new connection request and not seen before, create an admin notification
    if (!existing && customer.status === 'Pending') {
      Storage.addNotification({
        targetRole: 'admin',
        title: 'New Connection Request Received',
        message: `${customer.fullName} (${customer.mobile}) requested ${customer.connectionType} (${customer.planName}) in ${customer.area}.`,
        type: 'Customer Registered',
        isRead: false,
        link: '/admin/customers',
      });
      Storage.addAuditLog(
        'Realtime Connection Request',
        `Received new connection request from ${customer.fullName} (${customer.customerId}) via Supabase Realtime.`
      );
    }
  } else if (eventType === 'UPDATE' && newRecord) {
    const customer = mapDbRowToCustomer(newRecord);
    Storage.upsertCustomer(customer);
  } else if (eventType === 'DELETE' && oldRecord) {
    const targetId = String(oldRecord.id || oldRecord.customer_id || oldRecord.customerId);
    if (targetId) {
      Storage.deleteCustomer(targetId);
    }
  }
}

/**
 * Fetches latest customer details by mobile number from Supabase and syncs to Storage.
 */
export async function fetchCustomerByMobile(mobile: string): Promise<Customer | null> {
  const cleanMobile = mobile.trim();
  if (!cleanMobile) return null;

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase
        .from('connection_requests')
        .select('*')
        .eq('mobile', cleanMobile)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0) {
        const cust = mapDbRowToCustomer(data[0]);
        Storage.upsertCustomer(cust);
        return cust;
      }
    } catch (err) {
      console.warn('[Supabase Sync] Error fetching customer by mobile:', err);
    }
  }

  // Fallback to local storage
  const localCust = Storage.getCustomers().find((c) => c.mobile === cleanMobile);
  return localCust || null;
}

/**
 * Fetches all connection requests and customers from Supabase and synchronizes them into local storage.
 */
export async function fetchConnectionRequestsFromSupabase(): Promise<Customer[]> {
  if (!isSupabaseConfigured()) {
    return Storage.getCustomers();
  }

  const fetchedCustomers: Customer[] = [];

  // Try fetching from connection_requests table
  try {
    const { data: connData, error: connError } = await supabase
      .from('connection_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (!connError && connData && Array.isArray(connData)) {
      connData.forEach((row) => {
        const cust = mapDbRowToCustomer(row);
        Storage.upsertCustomer(cust);
        fetchedCustomers.push(cust);
      });
    }
  } catch (err) {
    console.debug('[Supabase Sync] connection_requests table fetch notice:', err);
  }

  // Also try fetching from customers table if it exists
  try {
    const { data: custData, error: custError } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (!custError && custData && Array.isArray(custData)) {
      custData.forEach((row) => {
        const cust = mapDbRowToCustomer(row);
        Storage.upsertCustomer(cust);
        fetchedCustomers.push(cust);
      });
    }
  } catch (err) {
    console.debug('[Supabase Sync] customers table fetch notice:', err);
  }

  return Storage.getCustomers();
}

/**
 * Subscribes to Supabase Realtime for connection requests & customers
 * and establishes a resilient background polling interval (every 4s).
 */
let pollingIntervalId: any = null;

export function initSupabaseRealtimeSync(onUpdate?: () => void): () => void {
  if (!isSupabaseConfigured()) {
    console.warn('[Supabase Realtime] Supabase credentials not found. Operating in local store mode.');
    return () => {};
  }

  // 1. Perform initial fetch immediately
  fetchConnectionRequestsFromSupabase()
    .then(() => {
      if (onUpdate) onUpdate();
    })
    .catch((err) => {
      console.warn('[Supabase Sync] Initial fetch error:', err);
    });

  // 2. Start resilient background polling every 4 seconds
  if (!pollingIntervalId) {
    pollingIntervalId = setInterval(() => {
      fetchConnectionRequestsFromSupabase()
        .then(() => {
          if (onUpdate) onUpdate();
        })
        .catch(() => {});
    }, 4000);
  }

  // 3. Setup Supabase Realtime channel if not already open
  if (!activeRealtimeChannel) {
    try {
      const channel = supabase
        .channel('srcv_connection_requests_realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'connection_requests',
          },
          (payload) => {
            try {
              handleRealtimePayload(payload, 'connection_requests');
              if (onUpdate) onUpdate();
            } catch (err) {
              console.warn('[Supabase Realtime] Payload error:', err);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'customers',
          },
          (payload) => {
            try {
              handleRealtimePayload(payload, 'customers');
              if (onUpdate) onUpdate();
            } catch (err) {
              console.warn('[Supabase Realtime] Payload error:', err);
            }
          }
        )
        .subscribe((status, err) => {
          if (status === 'SUBSCRIBED') {
            console.log('[Supabase Realtime] ✅ Channel active! Listening for live connection requests across devices.');
          } else if (status === 'CHANNEL_ERROR') {
            console.debug('[Supabase Realtime] Channel reconnecting (background polling active)...');
          }
        });

      activeRealtimeChannel = channel;
      isSyncInitialized = true;
    } catch (err) {
      console.debug('[Supabase Realtime] Subscription fallback:', err);
    }
  }

  return () => {
    // Keep subscription active globally across the application lifecycle
  };
}

/**
 * Inserts a new customer connection request into Supabase and updates local storage.
 * Automatically broadcasts realtime INSERT to all connected admin dashboards.
 */
export async function submitNewConnectionRequest(
  custData: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Customer> {
  // 1. Add to local storage immediately so user has zero latency
  const newCustomer = Storage.addCustomer(custData);

  // 2. Persist to Supabase if configured
  if (isSupabaseConfigured()) {
    const dbRow = mapCustomerToDbRow(newCustomer);

    // Try inserting into connection_requests table
    try {
      const { error: reqError } = await supabase
        .from('connection_requests')
        .insert([dbRow]);

      if (reqError) {
        console.warn('[Supabase Insert] connection_requests insert error:', reqError.message);
        
        // Also attempt insert into customers table as fallback
        const { error: custError } = await supabase
          .from('customers')
          .insert([dbRow]);
        if (custError) {
          console.warn('[Supabase Insert] customers insert error:', custError.message);
        } else {
          console.log('[Supabase Insert] Successfully inserted into customers table');
        }
      } else {
        console.log('[Supabase Insert] Successfully inserted into connection_requests table');
      }
    } catch (err) {
      console.warn('[Supabase Insert] Network/fetch error during insert:', err);
    }
  }

  return newCustomer;
}

/**
 * Updates a connection request in Supabase (e.g. approve/reject/status update).
 */
export async function updateConnectionRequestInSupabase(
  id: string,
  updates: Partial<Customer>
): Promise<Customer | null> {
  const updated = Storage.updateCustomer(id, updates);
  if (!updated) return null;

  if (isSupabaseConfigured()) {
    const dbUpdates: Record<string, any> = {};
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.password !== undefined) dbUpdates.password = updates.password;
    if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName;
    if (updates.email !== undefined) dbUpdates.email = updates.email;
    if (updates.mobile !== undefined) dbUpdates.mobile = updates.mobile;
    if (updates.address !== undefined) dbUpdates.address = updates.address;
    if (updates.area !== undefined) dbUpdates.area = updates.area;
    if (updates.pincode !== undefined) dbUpdates.pincode = updates.pincode;
    if (updates.installationAddress !== undefined) dbUpdates.installation_address = updates.installationAddress;
    if (updates.connectionType !== undefined) dbUpdates.connection_type = updates.connectionType;
    if (updates.planId !== undefined) {
      dbUpdates.plan_id = updates.planId;
      dbUpdates.planId = updates.planId;
    }
    if (updates.planName !== undefined) {
      dbUpdates.plan_name = updates.planName;
      dbUpdates.planName = updates.planName;
    }
    if (updates.planPrice !== undefined) dbUpdates.plan_price = updates.planPrice;
    if (updates.planValidityMonths !== undefined) dbUpdates.plan_validity_months = updates.planValidityMonths;
    if (updates.planStartDate !== undefined) dbUpdates.plan_start_date = updates.planStartDate;
    if (updates.planExpiryDate !== undefined) dbUpdates.plan_expiry_date = updates.planExpiryDate;
    if (updates.outstandingBalance !== undefined) {
      dbUpdates.outstanding_balance = updates.outstandingBalance;
      dbUpdates.outstandingBalance = updates.outstandingBalance;
    }
    if (updates.stbId !== undefined) dbUpdates.stb_id = updates.stbId;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    dbUpdates.updated_at = new Date().toISOString();

    try {
      // Update in connection_requests
      await supabase
        .from('connection_requests')
        .update(dbUpdates)
        .or(`id.eq.${id},customer_id.eq.${id}`);

      // Update in customers
      await supabase
        .from('customers')
        .update(dbUpdates)
        .or(`id.eq.${id},customer_id.eq.${id}`);
    } catch (err) {
      console.warn('[Supabase Update] Error updating record in Supabase:', err);
    }
  }

  return updated;
}

/**
 * Deletes a connection request from Supabase.
 */
export async function deleteConnectionRequestInSupabase(id: string): Promise<void> {
  Storage.deleteCustomer(id);

  if (isSupabaseConfigured()) {
    try {
      await supabase
        .from('connection_requests')
        .delete()
        .or(`id.eq.${id},customer_id.eq.${id}`);

      await supabase
        .from('customers')
        .delete()
        .or(`id.eq.${id},customer_id.eq.${id}`);
    } catch (err) {
      console.warn('[Supabase Delete] Error deleting record in Supabase:', err);
    }
  }
}
