export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');
  if (typeof res.status === 'function') {
    return res.status(200).json({ status: 'ok', message: 'Webhook received' });
  }
  res.statusCode = 200;
  return res.end(JSON.stringify({ status: 'ok', message: 'Webhook received' }));
}
