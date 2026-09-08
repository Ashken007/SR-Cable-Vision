import type { Request, Response } from 'express';
import {
  getCCAvenueConfig,
  encryptCCAvenue,
  stringifyParams,
  PLAN_CATALOG,
  parseRequestBody,
  sendJsonResponse,
} from '../_ccavenueCore';

export default async function handler(req: Request, res: Response) {
  if (req.method === 'OPTIONS') {
    return sendJsonResponse(res, 200, { ok: true });
  }

  if (req.method !== 'POST') {
    return sendJsonResponse(res, 405, { success: false, error: 'Method Not Allowed' });
  }

  try {
    const config = getCCAvenueConfig(req);
    const body = await parseRequestBody(req);
    const { customerId, planId, billingDetails } = body || {};

    if (!planId) {
      return sendJsonResponse(res, 400, { success: false, error: 'Missing planId in request' });
    }

    const plan = PLAN_CATALOG[planId];
    if (!plan) {
      return sendJsonResponse(res, 404, {
        success: false,
        error: `Selected plan (${planId}) was not found in catalog`,
      });
    }

    // Check credentials
    if (!config.merchantId || !config.accessCode || !config.workingKey) {
      return sendJsonResponse(res, 200, {
        success: false,
        requiresConfig: true,
        error: 'CCAvenue credentials are not configured in Vercel environment variables.',
        instructions: {
          merchantId: config.merchantId ? 'Configured' : 'Missing CCAVENUE_MERCHANT_ID',
          accessCode: config.accessCode ? 'Configured' : 'Missing CCAVENUE_ACCESS_CODE',
          workingKey: config.workingKey ? 'Configured' : 'Missing CCAVENUE_WORKING_KEY',
          mode: config.mode,
        },
      });
    }

    const timestamp = Date.now();
    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderId = `SRCV-ORD-${timestamp}-${rand}`;
    const orderAmount = plan.price.toFixed(2);

    const customerName = billingDetails?.fullName || billingDetails?.name || 'SR Cable Vision Subscriber';
    const customerMobile = billingDetails?.mobile || billingDetails?.phone || '9999999999';
    const customerEmail = billingDetails?.email || 'billing@srcablevision.in';
    const customerAddress = billingDetails?.address || 'SR Cable Vision Service Area';
    const customerCity = billingDetails?.city || billingDetails?.area || 'Chennai';
    const customerState = 'Tamil Nadu';
    const customerPincode = billingDetails?.pincode || '600028';
    const stbId = billingDetails?.stbId || '';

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

    const plainString = stringifyParams(params);
    const encRequest = encryptCCAvenue(plainString, config.workingKey);

    return sendJsonResponse(res, 200, {
      success: true,
      orderId,
      paymentUrl: config.gatewayUrl,
      encRequest,
      accessCode: config.accessCode,
    });
  } catch (err: any) {
    console.error('[CCAvenue Initiate Payment Error]:', err);
    return sendJsonResponse(res, 500, {
      success: false,
      error: err?.message || 'Internal Payment Server Error',
    });
  }
}
