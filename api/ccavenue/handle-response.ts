import crypto from 'node:crypto';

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

function decryptCCAvenue(encText: string, workingKey: string): string {
  const m = crypto.createHash('md5');
  m.update(workingKey);
  const key = m.digest();
  const iv = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f]);
  const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
  let decoded = decipher.update(encText, 'hex', 'utf8');
  decoded += decipher.final('utf8');
  return decoded;
}

function parseQueryParams(queryString: string): Record<string, string> {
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

function renderRedirectHtml(options: {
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

export default async function handler(req: any, res: any) {
  try {
    const config = getCCAvenueConfig(req);
    const body = await parseRequestBody(req);

    const encResp = body?.encResp || (req.query?.encResp as string);

    if (!encResp) {
      res.setHeader('Content-Type', 'text/html');
      return res.status(400).send(
        renderRedirectHtml({
          status: 'Failed',
          title: 'Invalid Payment Callback',
          message: 'No encrypted response payload was received from CCAvenue.',
          orderId: 'N/A',
          amount: '0',
          redirectUrl: '/?payment=failed&reason=no_payload',
        })
      );
    }

    if (!config.workingKey) {
      res.setHeader('Content-Type', 'text/html');
      return res.status(500).send(
        renderRedirectHtml({
          status: 'Failed',
          title: 'Server Configuration Error',
          message: 'CCAvenue Working Key is not configured on the server.',
          orderId: 'N/A',
          amount: '0',
          redirectUrl: '/?payment=failed&reason=missing_working_key',
        })
      );
    }

    const decryptedText = decryptCCAvenue(encResp, config.workingKey);
    const responseParams = parseQueryParams(decryptedText);

    const orderId = responseParams.order_id || '';
    const orderStatus = responseParams.order_status || '';
    const trackingId = responseParams.tracking_id || '';
    const bankRefNo = responseParams.bank_ref_no || '';
    const amountStr = responseParams.amount || '0';
    const planName = responseParams.merchant_param5 || 'Cable TV Plan';
    const failureMessage = responseParams.failure_message || responseParams.status_message || 'Payment was not completed.';

    const isSuccess = orderStatus.toLowerCase() === 'success';

    const redirectUrl = isSuccess
      ? `/?payment=success&orderId=${encodeURIComponent(orderId)}&amount=${encodeURIComponent(amountStr)}&planName=${encodeURIComponent(planName)}&trackingId=${encodeURIComponent(trackingId)}&bankRefNo=${encodeURIComponent(bankRefNo)}`
      : `/?payment=failed&orderId=${encodeURIComponent(orderId)}&status=${encodeURIComponent(orderStatus)}&message=${encodeURIComponent(failureMessage)}`;

    res.setHeader('Content-Type', 'text/html');
    return res.status(200).send(
      renderRedirectHtml({
        status: isSuccess ? 'Success' : 'Failed',
        title: isSuccess ? 'Payment Successful!' : 'Payment Failed',
        message: isSuccess
          ? `Your payment of ₹${amountStr} for ${planName} was successful. Order ID: ${orderId}. Redirecting to your dashboard...`
          : `CCAvenue reported status: ${orderStatus}. ${failureMessage}`,
        orderId,
        amount: amountStr,
        redirectUrl,
      })
    );
  } catch (err: any) {
    console.error('[CCAvenue Response Handler Error]:', err);
    res.setHeader('Content-Type', 'text/html');
    return res.status(500).send(
      renderRedirectHtml({
        status: 'Failed',
        title: 'Payment Processing Error',
        message: err?.message || 'An error occurred while decrypting payment response.',
        orderId: 'N/A',
        amount: '0',
        redirectUrl: '/?payment=failed&reason=decrypt_error',
      })
    );
  }
}
