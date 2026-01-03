-- Create function_audit table for offline function call logging

CREATE TABLE IF NOT EXISTS public.function_audit (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  function_name text NOT NULL,
  user_id uuid,
  email text,
  ip text,
  request_body jsonb,
  request_headers jsonb,
  status text,
  error_message text,
  created_at timestamptz DEFAULT now()
);

-- Optional index to query recent calls quickly
CREATE INDEX IF NOT EXISTS function_audit_created_at_idx ON public.function_audit (created_at DESC);
CREATE INDEX IF NOT EXISTS function_audit_user_id_idx ON public.function_audit (user_id);
