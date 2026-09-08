import type { Request, Response } from 'express';
import { webhookHandler } from '../../src/server/ccavenue';

export default async function handler(req: Request, res: Response) {
  return webhookHandler(req, res);
}
