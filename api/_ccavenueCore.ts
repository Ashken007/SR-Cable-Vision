import crypto from 'crypto';

export interface PlanInfo {
  id: string;
  name: string;
  price: number;
}

export const PLAN_CATALOG: Record<string, PlanInfo> = {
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

export function getCCAvenueConfig(req?: any) {
  const merchantId = process.env.CCAVENUE_MERCHANT_ID || '';
  const accessCode = process.env.CCAVENUE_ACCESS_CODE || '';
  const workingKey = process.env.CCAVENUE_WORKING_KEY || '';
  const mode = (process.env.CCAVENUE_MODE === 'test' ? 'test' : 'production') as 'test' | 'production';

  const gatewayUrl = mode === 'test'
    ? 'https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction'
    : 'https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction';

  // Base URL resolution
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

export function stringifyParams(params: Record<string, string | number | undefined | null>): string {
  return Object.entries(params)
    .filter(([_, val]) => val !== undefined && val !== null)
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`)
    .join('&');
}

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

export async function parseRequestBody(req: any): Promise<any> {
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

export function sendJsonResponse(res: any, status: number, data: any) {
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

export function renderRedirectHtml(options: {
  status: 'Success' | 'Failed' | 'Aborted';
  title: string;
  message: string;
  orderId: string;
  amount: string;
  redirectUrl: string;
}): string {
  const isSuccess = options.status === 'Success';
  const color = isSuccess ? '#10b981' : '#f43f5e';
  const icon = isSuccess ? '✓' : '✕';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${options.title} - SR Cable Vision</title>
  <style>
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #090d16;
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 20px;
      box-sizing: border-box;
    }
    .card {
      background: #111827;
      border: 1px solid #1f2937;
      border-radius: 20px;
      padding: 36px 32px;
      max-width: 440px;
      width: 100%;
      text-align: center;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .badge {
      width: 64px;
      height: 64px;
      background: ${color}20;
      color: ${color};
      border: 2px solid ${color}40;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      font-weight: bold;
      margin: 0 auto 20px;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 22px;
      font-weight: 800;
    }
    p {
      margin: 0 0 20px;
      color: #94a3b8;
      font-size: 14px;
      line-height: 1.5;
    }
    .btn {
      display: inline-block;
      width: 100%;
      box-sizing: border-box;
      padding: 12px 20px;
      border-radius: 12px;
      background: #0284c7;
      color: white;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
      margin-top: 10px;
    }
  </style>
  <script>
    setTimeout(function() {
      window.location.href = "${options.redirectUrl}";
    }, 2500);
  </script>
</head>
<body>
  <div class="card">
    <div class="badge">${icon}</div>
    <h1>${options.title}</h1>
    <p>${options.message}</p>
    <a href="${options.redirectUrl}" class="btn">Return to Dashboard</a>
  </div>
</body>
</html>`;
}
