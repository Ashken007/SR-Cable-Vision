import crypto from 'node:crypto';

// Server-side Plan Catalog for price verification (Never trust client prices)
const PLAN_CATALOG: Record<string, { id: string; name: string; price: number }> = {
  'scv-tamil-silver': { id: 'scv-tamil-silver', name: 'SCV TAMIL SILVER', price: 261.96 },
  'scv-tamil-gold': { id: 'scv-tamil-gold', name: 'SCV TAMIL GOLD', price: 304.44 },
  'scv-tamil-diamond': { id: 'scv-tamil-diamond', name: 'SCV TAMIL DIAMOND', price: 462.56 },
  'scv-bronze-hd': { id: 'scv-bronze-hd', name: 'SCV BRONZE HD', price: 382.91 },
  'scv-silver-hd': { id: 'scv-silver-hd', name: 'SCV SILVER HD', price: 596.49 },
  'scv-hindi-1': { id: 'scv-hindi-1', name: 'SCV HINDI 1', price: 299.72 },
  'scv-hindi-2': { id: 'scv-hindi-2', name: 'SCV HINDI 2', price: 521.56 },
  'scv-hindi-basic-hd': { id: 'scv-hindi-basic-hd', name: 'SCV HINDI BASIC HD', price: 387.04 },
  'scv-hindi-value-hd': { id: 'scv-hindi-value-hd', name: 'SCV HINDI VALUE HD', price: 437.19 },
  'scv-hindi-premium-hd': { id: 'scv-hindi-premium-hd', name: 'SCV HINDI PREMIUM HD', price: 518.61 },
  'scv-telugu-bronze': { id: 'scv-telugu-bronze', name: 'SCV TELUGU BRONZE', price: 300.90 },
  'scv-telugu-silver': { id: 'scv-telugu-silver', name: 'SCV TELUGU SILVER', price: 330.40 },
  'scv-telugu-gold': { id: 'scv-telugu-gold', name: 'SCV TELUGU GOLD', price: 337.48 },
  'scv-telugu-diamond': { id: 'scv-telugu-diamond', name: 'SCV TELUGU DIAMOND', price: 482.62 },
  'scv-malayalam-bronze': { id: 'scv-malayalam-bronze', name: 'SCV MALAYALAM BRONZE', price: 266.80 },
  'scv-malayalam-silver': { id: 'scv-malayalam-silver', name: 'SCV MALAYALAM SILVER', price: 302.20 },
  'scv-malayalam-gold': { id: 'scv-malayalam-gold', name: 'SCV MALAYALAM GOLD', price: 303.38 },
  'scv-malayalam-diamond': { id: 'scv-malayalam-diamond', name: 'SCV MALAYALAM DIAMOND', price: 442.62 },
  'scv-kannada-bronze': { id: 'scv-kannada-bronze', name: 'SCV KANNADA BRONZE', price: 297.36 },
  'scv-kannada-silver': { id: 'scv-kannada-silver', name: 'SCV KANNADA SILVER', price: 320.96 },
  'scv-kannada-gold': { id: 'scv-kannada-gold', name: 'SCV KANNADA GOLD', price: 333.94 },
  'scv-kannada-diamond': { id: 'scv-kannada-diamond', name: 'SCV KANNADA DIAMOND', price: 474.36 },
  'scv-fta-basic-1': { id: 'scv-fta-basic-1', name: 'TA BASIC 1', price: 153.40 },
  'scv-fta-basic-2': { id: 'scv-fta-basic-2', name: 'TA BASIC 2', price: 153.40 },
  'scv-combo-gold-100mbps': { id: 'scv-combo-gold-100mbps', name: 'SCV Gold Cable + 100Mbps Fiber Combo', price: 699.00 },
  'scv-combo-diamond-300mbps': { id: 'scv-combo-diamond-300mbps', name: 'SCV Diamond HD + 300Mbps Ultra Combo', price: 999.00 },
  'scv-broadband-150mbps': { id: 'scv-broadband-150mbps', name: 'SR Ultra Fiber 150Mbps Standalone', price: 599.00 },
};

function getCCAvenueConfig(req?: any) {
  const merchantId = process.env.CCAVENUE_MERCHANT_ID || '4471121';
  const accessCode = process.env.CCAVENUE_ACCESS_CODE || 'AVUH96NI38AH62HUHA';
  const workingKey = process.env.CCAVENUE_WORKING_KEY || '6B2FC333307A6E23BB5C25D9481F3FB1';
  const mode = process.env.CCAVENUE_MODE === 'test' ? 'test' : 'production';

  const gatewayUrl = mode === 'test'
    ? 'https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction'
    : 'https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction';

  let baseUrl = process.env.APP_URL || '';
  if (!baseUrl && req) {
    const host = (req.headers && req.headers.host) || (typeof req.get === 'function' ? req.get('host') : '') || 'srcablevision.in';
    const proto = (req.headers && (req.headers['x-forwarded-proto'] || req.headers['x-forwarded-protocol'])) || req.protocol || 'https';
    baseUrl = `${proto}://${host}`;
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

function encryptCCAvenue(plainText: string, workingKey: string): string {
  const m = crypto.createHash('md5');
  m.update(workingKey);
  const key = m.digest();
  const iv = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f]);
  const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
  let encoded = cipher.update(plainText, 'utf8', 'hex');
  encoded += cipher.final('hex');
  return encoded;
}

function stringifyParams(params: Record<string, string | number | undefined | null>): string {
  return Object.entries(params)
    .filter(([_, val]) => val !== undefined && val !== null)
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`)
    .join('&');
}

async function parseRequestBody(req: any): Promise<any> {
  if (req.body) {
    if (typeof req.body === 'object') return req.body;
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        const params = new URLSearchParams(req.body);
        const obj: Record<string, string> = {};
        params.forEach((v, k) => { obj[k] = v; });
        return obj;
      }
    }
  }

  return new Promise((resolve) => {
    let data = '';
    if (typeof req.on !== 'function') {
      return resolve({});
    }
    req.on('data', (chunk: any) => { data += chunk; });
    req.on('end', () => {
      try {
        resolve(JSON.parse(data));
      } catch {
        try {
          const params = new URLSearchParams(data);
          const obj: Record<string, string> = {};
          params.forEach((v, k) => { obj[k] = v; });
          resolve(obj);
        } catch {
          resolve({});
        }
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJsonResponse(res: any, status: number, data: any) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (typeof res.status === 'function') {
    res.status(status);
    if (typeof res.json === 'function') {
      return res.json(data);
    }
  } else {
    res.statusCode = status;
  }
  return res.end(JSON.stringify(data));
}

export default async function handler(req: any, res: any) {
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
        error: 'CCAvenue credentials (CCAVENUE_MERCHANT_ID, CCAVENUE_ACCESS_CODE, CCAVENUE_WORKING_KEY) are not configured in Vercel environment variables.',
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
