export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');
  const data = {
    status: 'ok',
    service: 'SR Cable Vision Backend Engine (Vercel Serverless)',
    timestamp: new Date().toISOString(),
  };
  if (typeof res.status === 'function') {
    return res.status(200).json(data);
  }
  res.statusCode = 200;
  return res.end(JSON.stringify(data));
}
