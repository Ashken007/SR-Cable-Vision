import type { Request, Response } from 'express';

export default function handler(req: Request, res: Response) {
  res.json({
    status: 'ok',
    service: 'SR Cable Vision Backend Engine (Vercel Serverless)',
    timestamp: new Date().toISOString(),
  });
}
