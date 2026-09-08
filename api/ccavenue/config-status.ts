export default function handler(req: any, res: any) {
  const merchantId = process.env.CCAVENUE_MERCHANT_ID || '4471121';
  const accessCode = process.env.CCAVENUE_ACCESS_CODE || 'AVUH96NI38AH62HUHA';
  const workingKey = process.env.CCAVENUE_WORKING_KEY || '6B2FC333307A6E23BB5C25D9481F3FB1';
  const mode = process.env.CCAVENUE_MODE === 'test' ? 'test' : 'production';

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  const data = {
    status: 'ok',
    isConfigured: Boolean(merchantId && accessCode && workingKey),
    merchantIdConfigured: Boolean(merchantId),
    accessCodeConfigured: Boolean(accessCode),
    workingKeyConfigured: Boolean(workingKey),
    mode,
    endpoints: {
      initiate: '/api/ccavenue/initiate-payment',
      response: '/api/ccavenue/handle-response',
    },
  };

  if (typeof res.status === 'function') {
    res.status(200);
    if (typeof res.json === 'function') {
      return res.json(data);
    }
  } else {
    res.statusCode = 200;
  }
  return res.end(JSON.stringify(data));
}
