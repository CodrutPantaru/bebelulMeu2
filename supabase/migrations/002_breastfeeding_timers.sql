-- Create table for active breastfeeding timers
CREATE TABLE IF NOT EXISTS public.breastfeeding_timers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription JSONB NOT NULL,
  start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notification_interval_minutes INTEGER NOT NULL,
  notification_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.breastfeeding_timers ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see/manage their own timers
CREATE POLICY "Users can manage their own timers"
  ON public.breastfeeding_timers
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Index for efficient cron queries
CREATE INDEX idx_breastfeeding_timers_notification 
  ON public.breastfeeding_timers(notification_sent, start_time, notification_interval_minutes)
  WHERE notification_sent = FALSE;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_breastfeeding_timers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
CREATE TRIGGER update_breastfeeding_timers_timestamp
  BEFORE UPDATE ON public.breastfeeding_timers
  FOR EACH ROW
  EXECUTE FUNCTION update_breastfeeding_timers_updated_at();
