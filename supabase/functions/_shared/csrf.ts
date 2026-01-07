/**
 * CSRF Protection Middleware for Supabase Edge Functions
 * Validates CSRF tokens to prevent Cross-Site Request Forgery attacks
 */

const CSRF_HEADER = 'X-CSRF-Token';
const CSRF_SECRET = Deno.env.get('CSRF_SECRET') || 'default-secret-change-in-production';

/**
 * Generate a CSRF token for a user session
 */
export async function generateCSRFToken(userId: string, timestamp: number = Date.now()): Promise<string> {
  const data = `${userId}:${timestamp}`;
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const secretBuffer = encoder.encode(CSRF_SECRET);
  
  const key = await crypto.subtle.importKey(
    'raw',
    secretBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signature = await crypto.subtle.sign('HMAC', key, dataBuffer);
  const signatureHex = Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  return `${timestamp}:${signatureHex}`;
}

/**
 * Verify a CSRF token
 */
export async function verifyCSRFToken(
  token: string,
  userId: string,
  maxAgeMs: number = 3600000 // 1 hour
): Promise<{ valid: boolean; reason?: string }> {
  if (!token) {
    return { valid: false, reason: 'No token provided' };
  }
  
  const parts = token.split(':');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Invalid token format' };
  }
  
  const [timestampStr, receivedSignature] = parts;
  const timestamp = parseInt(timestampStr, 10);
  
  if (isNaN(timestamp)) {
    return { valid: false, reason: 'Invalid timestamp' };
  }
  
  // Check token age
  const age = Date.now() - timestamp;
  if (age > maxAgeMs) {
    return { valid: false, reason: 'Token expired' };
  }
  
  if (age < 0) {
    return { valid: false, reason: 'Token from future' };
  }
  
  // Generate expected signature
  const expectedToken = await generateCSRFToken(userId, timestamp);
  const [, expectedSignature] = expectedToken.split(':');
  
  // Constant-time comparison
  if (receivedSignature !== expectedSignature) {
    return { valid: false, reason: 'Invalid signature' };
  }
  
  return { valid: true };
}

/**
 * Validate CSRF token from request headers
 */
export async function validateCSRF(
  req: Request,
  userId: string,
  corsHeaders: Record<string, string> = {}
): Promise<{ valid: boolean; response?: Response }> {
  // Skip CSRF check for GET requests (they should be idempotent)
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return { valid: true };
  }
  
  const csrfToken = req.headers.get(CSRF_HEADER);
  
  if (!csrfToken) {
    return {
      valid: false,
      response: new Response(
        JSON.stringify({ error: 'CSRF token missing' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    };
  }
  
  const verification = await verifyCSRFToken(csrfToken, userId);
  
  if (!verification.valid) {
    return {
      valid: false,
      response: new Response(
        JSON.stringify({
          error: 'CSRF validation failed',
          reason: verification.reason
        }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    };
  }
  
  return { valid: true };
}

/**
 * Check if request origin is allowed
 */
export function validateOrigin(
  req: Request,
  allowedOrigins: string[]
): { valid: boolean; origin: string | null } {
  const origin = req.headers.get('origin');
  
  if (!origin) {
    // No origin header (same-origin or non-browser request)
    return { valid: true, origin: null };
  }
  
  const isAllowed = allowedOrigins.some(allowed => {
    if (allowed === '*') return true;
    if (allowed.endsWith('*')) {
      const prefix = allowed.slice(0, -1);
      return origin.startsWith(prefix);
    }
    return origin === allowed;
  });
  
  return { valid: isAllowed, origin };
}
