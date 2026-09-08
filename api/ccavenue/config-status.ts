import type { Request, Response } from 'express';
import { getCCAvenueConfig } from '../../src/server/ccavenue';

export default async function handler(req: Request, res: Response) {
  const config = getCCAvenueConfig(req);
  return res.json({
    status: 'ok',
    isConfigured: Boolean(config.merchantId && config.accessCode && config.workingKey),
    merchantIdConfigured: Boolean(config.merchantId),
    accessCodeConfigured: Boolean(config.accessCode),
    workingKeyConfigured: Boolean(config.workingKey),
    mode: config.mode,
    endpoints: {
      initiate: '/api/ccavenue/initiate-payment',
      response: '/api/ccavenue/handle-response',
      webhook: '/api/ccavenue/webhook',
    },
  });
}
