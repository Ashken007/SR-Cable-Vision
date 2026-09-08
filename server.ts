import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  initiatePaymentHandler,
  handleResponseHandler,
  webhookHandler,
  getOrderStatusHandler,
  getCCAvenueConfig,
} from './src/server/ccavenue';

const app = express();
const PORT = 3000;
const server = http.createServer(app);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// In-Memory simulated OTP cache for server endpoints
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'SR Cable Vision Backend Engine', timestamp: new Date().toISOString() });
});

// CCAvenue Payment Gateway Endpoints (Server-Side Only)
app.post('/api/ccavenue/initiate-payment', initiatePaymentHandler);
app.post('/api/ccavenue/handle-response', handleResponseHandler);
app.post('/api/ccavenue/webhook', webhookHandler);
app.get('/api/ccavenue/order-status/:orderId', getOrderStatusHandler);
app.get('/api/ccavenue/config-status', (req, res) => {
  const config = getCCAvenueConfig(req);
  res.json({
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
});

// Auth OTP Request
app.post('/api/auth/otp/send', (req, res) => {
  const { identifier, channel } = req.body; // email or mobile
  if (!identifier) {
    return res.status(400).json({ error: 'Email or Mobile number is required' });
  }

  // Generate 6 digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 mins

  otpStore.set(identifier, { otp, expiresAt });

  console.log(`[OTP SERVICE] Generated ${channel} OTP for ${identifier}: ${otp}`);

  res.json({
    success: true,
    message: `OTP sent to ${identifier} via ${channel || 'SMS/Email'}`,
    // In dev simulation, returning OTP so tester can auto-fill
    devOtp: otp,
  });
});

// Auth OTP Verify
app.post('/api/auth/otp/verify', (req, res) => {
  const { identifier, otp } = req.body;
  if (!identifier || !otp) {
    return res.status(400).json({ error: 'Identifier and OTP are required' });
  }

  const stored = otpStore.get(identifier);

  // Accept test master OTP 123456 or generated OTP
  if (otp === '123456' || (stored && stored.otp === otp && Date.now() < stored.expiresAt)) {
    otpStore.delete(identifier);
    return res.json({ success: true, message: 'OTP verified successfully' });
  }

  return res.status(400).json({ success: false, error: 'Invalid or expired OTP code. Please retry.' });
});

// Start Express Server with Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SR Cable Vision Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
