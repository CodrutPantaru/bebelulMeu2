/**
 * Rate Limiting Middleware for Supabase Edge Functions
 * Prevents abuse by limiting the number of requests per IP/user
 */

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  keyPrefix?: string;
}

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const rateLimitStore: RateLimitStore = {};

/**
 * Clean up expired entries periodically
 */
function cleanupExpiredEntries() {
  const now = Date.now();
  Object.keys(rateLimitStore).forEach(key => {
    if (rateLimitStore[key].resetTime < now) {
      delete rateLimitStore[key];
    }
  });
}

// Cleanup every 5 minutes
setInterval(cleanupExpiredEntries, 5 * 60 * 1000);

/**
 * Rate limit checker
 * Returns true if request should be allowed, false if rate limit exceeded
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = {
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
    keyPrefix: 'rl'
  }
): { allowed: boolean; resetTime: number; remaining: number } {
  const key = `${config.keyPrefix}:${identifier}`;
  const now = Date.now();
  
  // Get or create rate limit entry
  let entry = rateLimitStore[key];
  
  if (!entry || entry.resetTime < now) {
    // Create new entry or reset expired one
    entry = {
      count: 0,
      resetTime: now + config.windowMs
    };
    rateLimitStore[key] = entry;
  }
  
  // Increment count
  entry.count++;
  
  const allowed = entry.count <= config.maxRequests;
  const remaining = Math.max(0, config.maxRequests - entry.count);
  
  return {
    allowed,
    resetTime: entry.resetTime,
    remaining
  };
}

/**
 * Get identifier from request (IP or user ID)
 */
export function getRequestIdentifier(req: Request, userId?: string): string {
  if (userId) {
    return `user:${userId}`;
  }
  
  // Try to get IP from headers
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return `ip:${forwardedFor.split(',')[0].trim()}`;
  }
  
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return `ip:${realIp}`;
  }
  
  // Fallback to a generic identifier
  return 'unknown';
}

/**
 * Create rate limit response
 */
export function createRateLimitResponse(resetTime: number, corsHeaders: Record<string, string> = {}): Response {
  const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);
  
  return new Response(
    JSON.stringify({
      error: 'Rate limit exceeded',
      message: 'Too many requests. Please try again later.',
      retryAfter
    }),
    {
      status: 429,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Retry-After': retryAfter.toString(),
        'X-RateLimit-Reset': new Date(resetTime).toISOString()
      }
    }
  );
}

/**
 * Middleware wrapper for rate limiting
 */
export function withRateLimit(
  handler: (req: Request) => Promise<Response>,
  config?: RateLimitConfig
) {
  return async (req: Request): Promise<Response> => {
    const identifier = getRequestIdentifier(req);
    const result = checkRateLimit(identifier, config);
    
    if (!result.allowed) {
      return createRateLimitResponse(result.resetTime);
    }
    
    const response = await handler(req);
    
    // Add rate limit headers to response
    response.headers.set('X-RateLimit-Limit', config?.maxRequests.toString() || '10');
    response.headers.set('X-RateLimit-Remaining', result.remaining.toString());
    response.headers.set('X-RateLimit-Reset', new Date(result.resetTime).toISOString());
    
    return response;
  };
}
