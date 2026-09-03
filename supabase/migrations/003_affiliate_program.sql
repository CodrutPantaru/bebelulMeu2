-- Affiliate partners and Stripe-attributed revenue.

CREATE TABLE IF NOT EXISTS public.affiliate_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  display_name TEXT NOT NULL,
  contact_email TEXT,
  commission_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (commission_rate >= 0 AND commission_rate <= 100),
  stripe_promotion_code_id TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT affiliate_partners_code_format CHECK (code ~ '^[A-Z0-9_-]{2,64}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS affiliate_partners_code_unique_idx
  ON public.affiliate_partners (LOWER(code));

CREATE TABLE IF NOT EXISTS public.affiliate_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES public.affiliate_partners(id) ON DELETE RESTRICT,
  affiliate_code TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  stripe_event_id TEXT NOT NULL UNIQUE,
  stripe_session_id TEXT,
  stripe_invoice_id TEXT,
  stripe_subscription_id TEXT,
  stripe_payment_intent_id TEXT,
  conversion_type TEXT NOT NULL CHECK (conversion_type IN ('one_time_payment', 'subscription_payment')),
  gross_amount BIGINT NOT NULL CHECK (gross_amount >= 0),
  currency TEXT NOT NULL,
  commission_rate NUMERIC(5, 2) NOT NULL CHECK (commission_rate >= 0 AND commission_rate <= 100),
  commission_amount BIGINT NOT NULL CHECK (commission_amount >= 0),
  refunded_amount BIGINT NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0),
  commission_refunded_amount BIGINT NOT NULL DEFAULT 0 CHECK (commission_refunded_amount >= 0),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'partially_refunded', 'refunded', 'disputed')),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS affiliate_conversions_partner_date_idx
  ON public.affiliate_conversions (partner_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS affiliate_conversions_user_idx
  ON public.affiliate_conversions (user_id);

CREATE INDEX IF NOT EXISTS affiliate_conversions_payment_intent_idx
  ON public.affiliate_conversions (stripe_payment_intent_id);

ALTER TABLE public.affiliate_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_conversions ENABLE ROW LEVEL SECURITY;

-- No public policies are intentional. Edge functions use the service role and
-- partner reporting should be exposed later through a dedicated authenticated API.

CREATE OR REPLACE FUNCTION public.update_affiliate_partner_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_affiliate_partner_timestamp ON public.affiliate_partners;
CREATE TRIGGER update_affiliate_partner_timestamp
  BEFORE UPDATE ON public.affiliate_partners
  FOR EACH ROW
  EXECUTE FUNCTION public.update_affiliate_partner_timestamp();
