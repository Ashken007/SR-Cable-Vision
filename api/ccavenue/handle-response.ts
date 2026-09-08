import type { Request, Response } from 'express';
import { handleResponseHandler } from '../../src/server/ccavenue';

export default async function handler(req: Request, res: Response) {
  return handleResponseHandler(req, res);
}
