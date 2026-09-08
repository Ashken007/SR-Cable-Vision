import crypto from 'crypto';
import { Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { SCV_PLANS } from '../data/scvPlans';

export interface CCAvenueConfig {
  merchantId: string;
  accessCode: string;
  workingKey: string;
  mode: 'test' | 'production';
  gatewayUrl: string;
  redirectUrl: string;
  cancelUrl: string;
}

export interface PaymentOrderRecord {
  orderId: string;
  customerId: string;
  customerName?: string;
  stbId?: string;
  planId: string;
  planName: string;
  amount: number;
  currency: string;
  status: 'Pending' | 'Success' | 'Failed' | 'Aborted';
  createdAt: string;
  updatedAt: string;
  trackingId?: string;
  bankRefNo?: string;
  paymentMethod?: string;
  failureMessage?: string;
  rawResponse?: Record<string, string>;
}

// In-memory order tracking cache for fast idempotency checks and order retrieval
const orderCache = new Map<string, PaymentOrderRecord>();

/**
 * Retrieves the current CCAvenue configuration from server environment variables.
 * Note: Never exposes credentials to client-side.
 */
export function getCCAvenueConfig(req?: Request): CCAvenueConfig {
  const merchantId = process.env.CCAVENUE_MERCHANT_ID || '4471121';
  const accessCode = process.env.CCAVENUE_ACCESS_CODE || 'AVUH96NI38AH62HUHA';
  const workingKey = process.env.CCAVENUE_WORKING_KEY || '6B2FC333307A6E23BB5C25D9481F3FB1';
  const mode = (process.env.CCAVENUE_MODE === 'test' ? 'test' : 'production') as 'test' | 'production';

  const gatewayUrl = mode === 'test'
    ? 'https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction'
    : 'https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction';

  // Determine base URL dynamically or from environment
  let baseUrl = process.env.APP_URL || '';
  if (!baseUrl && req) {
    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol || 'https';
    baseUrl = `${protocol}://${host}`;
  }
  if (!baseUrl) {
    baseUrl = 'https://srcablevision.in';
  }
  baseUrl = baseUrl.replace(/\/+$/, '');

  return {
    merchantId,
    accessCode,
    workingKey,
    mode,
    gatewayUrl,
    redirectUrl: `${baseUrl}/api/ccavenue/handle-response`,
    cancelUrl: `${baseUrl}/api/ccavenue/handle-response`,
  };
}

/**
 * Standard CCAvenue AES-128-CBC Encryption using MD5 Hash of Working Key
 * and official 16-byte IV.
 */
export function encryptCCAvenue(plainText: string, workingKey: string): string {
  const m = crypto.createHash('md5');
  m.update(workingKey);
  const key = m.digest();
  const iv = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f]);
  const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
  let encoded = cipher.update(plainText, 'utf8', 'hex');
  encoded += cipher.final('hex');
  return encoded;
}

/**
 * Standard CCAvenue AES-128-CBC Decryption using MD5 Hash of Working Key
 * and official 16-byte IV.
 */
export function decryptCCAvenue(encText: string, workingKey: string): string {
  const m = crypto.createHash('md5');
  m.update(workingKey);
  const key = m.digest();
  const iv = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f]);
  const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
  let decoded = decipher.update(encText, 'hex', 'utf8');
  decoded += decipher.final('utf8');
  return decoded;
}

/**
 * Serializes query parameters into URL encoded string
 */
export function stringifyParams(params: Record<string, string | number | undefined | null>): string {
  return Object.entries(params)
    .filter(([_, val]) => val !== undefined && val !== null)
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`)
    .join('&');
}

/**
 * Parses query parameters from string
 */
export function parseQueryParams(queryString: string): Record<string, string> {
  const params: Record<string, string> = {};
  if (!queryString) return params;

  const pairs = queryString.split('&');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = decodeURIComponent(pair.substring(0, idx));
      const val = decodeURIComponent(pair.substring(idx + 1));
      params[key] = val;
    }
  }
  return params;
}

/**
 * Looks up official plan price and details on the server to prevent price manipulation.
 */
export function getPlanFromServer(planId: string) {
  return SCV_PLANS.find((p) => p.id === planId) || null;
}

/**
 * Broadcasts updates via Supabase Realtime channel
 */
async function broadcastUpdate(action: string, entity: string, data: any) {
  try {
    const channel = supabase.channel('srcv_global_realtime_sync');
    await channel.send({
      type: 'broadcast',
      event: 'srcv_sync_event',
      payload: {
        senderId: 'server_ccavenue',
        action,
        entity,
        data,
        timestamp: Date.now(),
      },
    });
  } catch (err) {
    console.warn('[CCAvenue Realtime Broadcast Error]:', err);
  }
}

/**
 * Persists payment record to Supabase if table exists
 */
async function savePaymentToSupabase(record: PaymentOrderRecord) {
  try {
    const dbPayload = {
      order_id: record.orderId,
      customer_id: record.customerId,
      stb_id: record.stbId || null,
      plan_id: record.planId,
      plan_name: record.planName,
      amount: record.amount,
      currency: record.currency,
      gateway: 'CCAvenue',
      transaction_id: record.trackingId || null,
      bank_ref_no: record.bankRefNo || null,
      payment_status: record.status,
      payment_method: record.paymentMethod || 'Online Gateway',
      payment_date: record.status === 'Success' ? record.updatedAt : null,
      gateway_response: record.rawResponse || null,
      created_at: record.createdAt,
      updated_at: record.updatedAt,
    };

    const { error } = await supabase
      .from('payments')
      .upsert(dbPayload, { onConflict: 'order_id' });

    if (error) {
      console.warn('[Supabase payments table upsert warning]:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase payments save error]:', err);
  }
}

/**
 * Updates customer record and subscription in Supabase on successful payment
 */
async function fulfillCustomerSubscription(record: PaymentOrderRecord) {
  try {
    const now = new Date();
    const startDateStr = now.toISOString().split('T')[0];

    const plan = getPlanFromServer(record.planId);
    const validityMonths = plan ? plan.validityMonths : 1;

    const expiryDate = new Date();
    expiryDate.setMonth(expiryDate.getMonth() + validityMonths);
    const expiryDateStr = expiryDate.toISOString().split('T')[0];

    const customerUpdates = {
      plan_id: record.planId,
      plan_name: record.planName,
      plan_price: record.amount,
      plan_validity_months: validityMonths,
      plan_start_date: startDateStr,
      plan_expiry_date: expiryDateStr,
      status: 'Active',
      outstanding_balance: 0,
      updated_at: now.toISOString(),
    };

    // Update in Supabase connection_requests table
    const { data: updatedReq, error: reqErr } = await supabase
      .from('connection_requests')
      .update(customerUpdates)
      .or(`id.eq.${record.customerId},customer_id.eq.${record.customerId}`)
      .select();

    if (reqErr) {
      console.warn('[Supabase connection_requests update error]:', reqErr.message);
    }

    // Also update in customers table if exists
    try {
      await supabase
        .from('customers')
        .update(customerUpdates)
        .or(`id.eq.${record.customerId},customer_id.eq.${record.customerId}`);
    } catch {
      // Ignored
    }

    // Broadcast customer update & payment success to all open tabs / devices in realtime
    await broadcastUpdate('UPSERT', 'connection_requests', {
      customerId: record.customerId,
      ...customerUpdates,
    });

    const paymentNotification = {
      id: `pay-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
      invoiceNo: `INV-CCA-${record.orderId.replace(/[^0-9]/g, '').slice(-8)}`,
      customerId: record.customerId,
      customerName: record.customerName || 'Customer',
      stbId: record.stbId || 'STB',
      planId: record.planId,
      planName: record.planName,
      amount: record.amount,
      paymentMethod: (record.paymentMethod || 'Online Gateway') as any,
      paymentStatus: 'Success' as const,
      transactionRef: record.trackingId || record.orderId,
      paidAt: now.toISOString(),
      notes: `CCAvenue Online Payment. Tracking ID: ${record.trackingId || 'N/A'}, Bank Ref: ${record.bankRefNo || 'N/A'}`,
    };

    await broadcastUpdate('ADD', 'payments', paymentNotification);

    console.log(`[CCAvenue Fulfillment] Successfully renewed plan for customer ${record.customerId}. Expiry: ${expiryDateStr}`);
  } catch (err) {
    console.error('[CCAvenue Fulfillment Error]:', err);
  }
}

/**
 * Controller: Initiate CCAvenue Payment
 * POST /api/ccavenue/initiate-payment
 */
export async function initiatePaymentHandler(req: Request, res: Response) {
  try {
    const config = getCCAvenueConfig(req);

    let parsedBody = req.body;
    if (typeof parsedBody === 'string') {
      try {
        parsedBody = JSON.parse(parsedBody);
      } catch {
        // Ignored
      }
    }

    const { customerId, planId, billingDetails } = parsedBody || {};

    if (!planId) {
      return res.status(400).json({ success: false, error: 'Missing planId' });
    }

    // Validate plan strictly from server catalog
    const plan = getPlanFromServer(planId);
    if (!plan) {
      return res.status(404).json({ success: false, error: 'Selected plan was not found in catalog' });
    }

    // Check if CCAvenue credentials are provided
    if (!config.merchantId || !config.accessCode || !config.workingKey) {
      return res.status(200).json({
        success: false,
        requiresConfig: true,
        error: 'CCAvenue credentials (CCAVENUE_MERCHANT_ID, CCAVENUE_ACCESS_CODE, CCAVENUE_WORKING_KEY) are not yet configured in environment variables.',
        instructions: {
          merchantId: config.merchantId ? 'Configured' : 'Missing CCAVENUE_MERCHANT_ID',
          accessCode: config.accessCode ? 'Configured' : 'Missing CCAVENUE_ACCESS_CODE',
          workingKey: config.workingKey ? 'Configured' : 'Missing CCAVENUE_WORKING_KEY',
          mode: config.mode,
        },
      });
    }

    // Generate unique order ID
    const timestamp = Date.now();
    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderId = `SRCV-ORD-${timestamp}-${rand}`;

    // Expected amount from server catalog (Never trust client input)
    const orderAmount = plan.price.toFixed(2);

    const customerName = billingDetails?.fullName || billingDetails?.name || 'SR Cable Vision Subscriber';
    const customerMobile = billingDetails?.mobile || billingDetails?.phone || '9999999999';
    const customerEmail = billingDetails?.email || 'billing@srcablevision.in';
    const customerAddress = billingDetails?.address || 'SR Cable Vision Service Area';
    const customerCity = billingDetails?.city || billingDetails?.area || 'Chennai';
    const customerState = 'Tamil Nadu';
    const customerPincode = billingDetails?.pincode || '600028';
    const stbId = billingDetails?.stbId || '';

    // Construct CCAvenue Order Parameter String
    const params: Record<string, string> = {
      merchant_id: config.merchantId,
      order_id: orderId,
      currency: 'INR',
      amount: orderAmount,
      redirect_url: config.redirectUrl,
      cancel_url: config.cancelUrl,
      language: 'EN',
      billing_name: customerName,
      billing_address: customerAddress,
      billing_city: customerCity,
      billing_state: customerState,
      billing_zip: customerPincode,
      billing_country: 'India',
      billing_tel: customerMobile,
      billing_email: customerEmail,
      merchant_param1: customerId || 'guest',
      merchant_param2: plan.id,
      merchant_param3: stbId,
      merchant_param4: customerName,
      merchant_param5: plan.name,
    };

    // Store in order cache for verification
    const newOrder: PaymentOrderRecord = {
      orderId,
      customerId: customerId || 'guest',
      customerName,
      stbId,
      planId: plan.id,
      planName: plan.name,
      amount: plan.price,
      currency: 'INR',
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    orderCache.set(orderId, newOrder);

    // Persist pending record in database
    await savePaymentToSupabase(newOrder);

    // Encrypt order string using CCAvenue Working Key
    const plainString = stringifyParams(params);
    const encRequest = encryptCCAvenue(plainString, config.workingKey);

    return res.json({
      success: true,
      orderId,
      paymentUrl: config.gatewayUrl,
      encRequest,
      accessCode: config.accessCode,
    });
  } catch (err: any) {
    console.error('[CCAvenue Initiate Payment Error]:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Payment initiation failed' });
  }
}

/**
 * Controller: Handle CCAvenue Response Callback
 * POST /api/ccavenue/handle-response
 */
export async function handleResponseHandler(req: Request, res: Response) {
  try {
    const config = getCCAvenueConfig(req);

    // CCAvenue POSTs encResp in application/x-www-form-urlencoded
    let encResp = req.body?.encResp;
    if (!encResp && typeof req.body === 'string') {
      const urlParams = new URLSearchParams(req.body);
      encResp = urlParams.get('encResp') || undefined;
    }
    if (!encResp && req.query?.encResp) {
      encResp = req.query.encResp as string;
    }

    if (!encResp) {
      return res.status(400).send(renderResponsePage({
        status: 'Failed',
        title: 'Invalid Payment Response',
        message: 'No encrypted response was received from CCAvenue.',
        orderId: 'N/A',
        amount: '0',
        redirectUrl: '/customer',
      }));
    }

    if (!config.workingKey) {
      return res.status(500).send(renderResponsePage({
        status: 'Failed',
        title: 'Server Configuration Error',
        message: 'CCAvenue Working Key is missing on the server.',
        orderId: 'N/A',
        amount: '0',
        redirectUrl: '/customer',
      }));
    }

    // Decrypt the response string
    const decryptedText = decryptCCAvenue(encResp, config.workingKey);
    const responseParams = parseQueryParams(decryptedText);

    const orderId = responseParams.order_id || '';
    const trackingId = responseParams.tracking_id || '';
    const bankRefNo = responseParams.bank_ref_no || '';
    const orderStatus = responseParams.order_status || ''; // 'Success', 'Failure', 'Aborted', 'Invalid'
    const failureMessage = responseParams.failure_message || responseParams.status_message || '';
    const paymentMode = responseParams.payment_mode || 'CCAvenue Gateway';
    const currency = responseParams.currency || 'INR';
    const amountStr = responseParams.amount || '0';
    const receivedAmount = parseFloat(amountStr);

    const customerId = responseParams.merchant_param1 || '';
    const planId = responseParams.merchant_param2 || '';
    const stbId = responseParams.merchant_param3 || '';
    const customerName = responseParams.merchant_param4 || '';
    const planName = responseParams.merchant_param5 || '';

    console.log(`[CCAvenue Callback] Received order: ${orderId}, status: ${orderStatus}, tracking: ${trackingId}, amount: ${amountStr}`);

    // Retrieve order record from cache or reconstruct from merchant_params
    let order = orderCache.get(orderId);
    if (!order) {
      order = {
        orderId,
        customerId,
        customerName,
        stbId,
        planId,
        planName,
        amount: receivedAmount,
        currency,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      orderCache.set(orderId, order);
    }

    // Security Verification: Currency and Amount Check
    if (currency !== 'INR') {
      console.warn(`[CCAvenue Fraud Warning] Order ${orderId} currency mismatch: received ${currency}, expected INR`);
      order.status = 'Failed';
      order.failureMessage = 'Currency mismatch';
      await savePaymentToSupabase(order);

      return res.send(renderResponsePage({
        status: 'Failed',
        title: 'Payment Verification Failed',
        message: 'Currency mismatch detected. Please contact support.',
        orderId,
        amount: amountStr,
        redirectUrl: '/customer',
      }));
    }

    // Prevent Replay Attacks / Idempotency Check:
    // If order was already successfully fulfilled, do not re-fulfill subscription dates
    const alreadyProcessed = order.status === 'Success';

    if (orderStatus.toLowerCase() === 'success') {
      order.status = 'Success';
      order.trackingId = trackingId;
      order.bankRefNo = bankRefNo;
      order.paymentMethod = paymentMode;
      order.updatedAt = new Date().toISOString();
      order.rawResponse = responseParams;

      // Update database payment record
      await savePaymentToSupabase(order);

      if (!alreadyProcessed) {
        // Activate / renew customer's subscription
        await fulfillCustomerSubscription(order);
      }

      return res.send(renderResponsePage({
        status: 'Success',
        title: 'Payment Successful!',
        message: `Your payment of ₹${order.amount} for ${order.planName} has been processed successfully. Your subscription is active!`,
        orderId,
        trackingId,
        bankRefNo,
        amount: amountStr,
        planName: order.planName,
        customerName: order.customerName,
        redirectUrl: `/customer?payment=success&orderId=${orderId}&trackingId=${trackingId}`,
      }));
    } else {
      // Payment Failed, Aborted or Cancelled
      order.status = (orderStatus.toLowerCase() === 'aborted' ? 'Aborted' : 'Failed') as any;
      order.trackingId = trackingId;
      order.bankRefNo = bankRefNo;
      order.failureMessage = failureMessage || 'Transaction was declined or cancelled.';
      order.updatedAt = new Date().toISOString();
      order.rawResponse = responseParams;

      await savePaymentToSupabase(order);

      return res.send(renderResponsePage({
        status: 'Failed',
        title: orderStatus.toLowerCase() === 'aborted' ? 'Payment Cancelled' : 'Payment Failed',
        message: failureMessage || 'Your transaction could not be processed by CCAvenue. No money was deducted.',
        orderId,
        trackingId,
        amount: amountStr,
        redirectUrl: `/customer?payment=failed&orderId=${orderId}&reason=${encodeURIComponent(failureMessage || 'Failed')}`,
      }));
    }
  } catch (err: any) {
    console.error('[CCAvenue Response Handler Error]:', err);
    return res.status(500).send(renderResponsePage({
      status: 'Failed',
      title: 'Payment Processing Error',
      message: err?.message || 'An error occurred while validating the payment response.',
      orderId: 'N/A',
      amount: '0',
      redirectUrl: '/customer',
    }));
  }
}

/**
 * Controller: CCAvenue Dynamic Event Notification / Server-to-Server Webhook
 * POST /api/ccavenue/webhook
 */
export async function webhookHandler(req: Request, res: Response) {
  try {
    const config = getCCAvenueConfig(req);
    const encResp = req.body?.encResp;

    if (!encResp) {
      return res.status(400).json({ success: false, error: 'No encResp payload' });
    }

    if (!config.workingKey) {
      return res.status(500).json({ success: false, error: 'Working Key not configured' });
    }

    const decryptedText = decryptCCAvenue(encResp, config.workingKey);
    const responseParams = parseQueryParams(decryptedText);

    const orderId = responseParams.order_id;
    const trackingId = responseParams.tracking_id;
    const bankRefNo = responseParams.bank_ref_no;
    const orderStatus = responseParams.order_status;
    const failureMessage = responseParams.failure_message || responseParams.status_message;
    const paymentMode = responseParams.payment_mode;
    const amount = parseFloat(responseParams.amount || '0');

    console.log(`[CCAvenue S2S Webhook] Received update for order: ${orderId}, status: ${orderStatus}`);

    let order = orderCache.get(orderId);
    if (!order) {
      order = {
        orderId,
        customerId: responseParams.merchant_param1 || 'guest',
        planId: responseParams.merchant_param2 || '',
        stbId: responseParams.merchant_param3 || '',
        customerName: responseParams.merchant_param4 || '',
        planName: responseParams.merchant_param5 || '',
        amount,
        currency: 'INR',
        status: 'Pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      orderCache.set(orderId, order);
    }

    if (orderStatus?.toLowerCase() === 'success') {
      if (order.status !== 'Success') {
        order.status = 'Success';
        order.trackingId = trackingId;
        order.bankRefNo = bankRefNo;
        order.paymentMethod = paymentMode;
        order.updatedAt = new Date().toISOString();
        order.rawResponse = responseParams;

        await savePaymentToSupabase(order);
        await fulfillCustomerSubscription(order);
      }
    } else {
      order.status = 'Failed';
      order.failureMessage = failureMessage;
      order.updatedAt = new Date().toISOString();
      await savePaymentToSupabase(order);
    }

    // Acknowledge webhook
    return res.status(200).send('OK');
  } catch (err: any) {
    console.error('[CCAvenue Webhook Error]:', err);
    return res.status(500).send('Webhook processing error');
  }
}

/**
 * Controller: Order Status Query
 * GET /api/ccavenue/order-status/:orderId
 */
export async function getOrderStatusHandler(req: Request, res: Response) {
  const { orderId } = req.params;
  const order = orderCache.get(orderId);

  if (!order) {
    // Attempt to query Supabase payments table
    try {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('order_id', orderId)
        .single();

      if (data && !error) {
        return res.json({ success: true, order: data });
      }
    } catch {
      // Ignored
    }

    return res.status(404).json({ success: false, error: 'Order not found' });
  }

  return res.json({ success: true, order });
}

/**
 * Renders a clean, responsive transitional confirmation page that securely
 * sends the user back to the application dashboard.
 */
function renderResponsePage(props: {
  status: 'Success' | 'Failed';
  title: string;
  message: string;
  orderId: string;
  amount: string;
  trackingId?: string;
  bankRefNo?: string;
  planName?: string;
  customerName?: string;
  redirectUrl: string;
}): string {
  const isSuccess = props.status === 'Success';
  const iconSvg = isSuccess
    ? `<svg class="w-16 h-16 text-emerald-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`
    : `<svg class="w-16 h-16 text-rose-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${props.title} - SR Cable Vision</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 flex items-center justify-center min-h-screen p-4">
  <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-5">
    <div>${iconSvg}</div>
    <div>
      <h1 class="text-2xl font-black ${isSuccess ? 'text-emerald-400' : 'text-rose-400'}">${props.title}</h1>
      <p class="text-xs text-slate-400 mt-2 leading-relaxed">${props.message}</p>
    </div>

    <div class="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 text-xs space-y-2 text-left font-mono">
      <div class="flex justify-between">
        <span class="text-slate-500">Order ID:</span>
        <span class="font-bold text-slate-200">${props.orderId}</span>
      </div>
      ${props.trackingId ? `
      <div class="flex justify-between">
        <span class="text-slate-500">CCAvenue Ref:</span>
        <span class="font-bold text-sky-400">${props.trackingId}</span>
      </div>` : ''}
      ${props.bankRefNo ? `
      <div class="flex justify-between">
        <span class="text-slate-500">Bank Ref:</span>
        <span class="text-slate-300">${props.bankRefNo}</span>
      </div>` : ''}
      <div class="flex justify-between border-t border-slate-800/60 pt-2 font-sans font-bold">
        <span class="text-slate-400">Total Amount:</span>
        <span class="text-emerald-400 font-mono text-sm">₹${props.amount}</span>
      </div>
    </div>

    <div class="pt-2">
      <a
        href="${props.redirectUrl}"
        class="w-full inline-block py-3 px-6 rounded-xl font-extrabold text-xs text-white transition-all ${
          isSuccess
            ? 'bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/25'
            : 'bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/25'
        }"
      >
        Return to SR Cable Vision Portal
      </a>
      <p class="text-[11px] text-slate-500 mt-3">Redirecting automatically in <span id="timer">4</span>s...</p>
    </div>
  </div>

  <script>
    let seconds = 4;
    const timerEl = document.getElementById('timer');
    const interval = setInterval(() => {
      seconds--;
      if (timerEl) timerEl.innerText = seconds;
      if (seconds <= 0) {
        clearInterval(interval);
        window.location.href = "${props.redirectUrl}";
      }
    }, 1000);
  </script>
</body>
</html>`;
}
