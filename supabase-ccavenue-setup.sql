-- ============================================================================
-- SR CABLE VISION: CCAvenue Payments Table Schema & Realtime Setup for Supabase
-- Run this in your Supabase Dashboard SQL Editor (https://app.supabase.com)
-- ============================================================================

-- 1. Create Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT UNIQUE NOT NULL,
  customer_id TEXT NOT NULL,
  stb_id TEXT,
  plan_id TEXT NOT NULL,
  plan_name TEXT,
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  gateway TEXT NOT NULL DEFAULT 'CCAvenue',
  transaction_id TEXT,
  bank_ref_no TEXT,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  payment_method TEXT,
  payment_date TIMESTAMPTZ,
  gateway_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create Indexes for High Performance Queries
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON public.payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_status ON public.payments(payment_status);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- 4. Create Policy allowing application client and server to read and insert payments
DROP POLICY IF EXISTS "Allow anon and authenticated access to payments" ON public.payments;
CREATE POLICY "Allow anon and authenticated access to payments"
ON public.payments
FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- 5. Enable Realtime Publications for Payments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'payments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
  END IF;
END $$;
