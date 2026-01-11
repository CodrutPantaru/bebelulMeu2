# 🔐 Security Implementation Checklist - BebelulMeu

## 1️⃣ **Verify Row-Level Security (RLS) on All Tables**

### Quick Check - Run in Supabase SQL Editor:

```sql
-- Check which tables have RLS enabled
SELECT 
  t.tablename,
  CASE WHEN c.relrowsecurity THEN '✅ ENABLED' ELSE '❌ DISABLED' END as rls_status
FROM pg_tables t
LEFT JOIN pg_class c ON c.relname = t.tablename AND c.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = t.schemaname)
WHERE t.schemaname = 'public'
ORDER BY t.tablename;
```

### Expected Output:
```
✅ ENABLED tables (critical):
- auth.users (built-in, protected by Supabase)
- children (user data)
- measurements (user data)
- feeding_sessions (user data)
- sleeping_sessions (user data)
- medications (user data)
- vaccines (user data)
- diapers (user data)
- teething (user data)
- breastfeeding_timers (user data) ✅ Already done
```

---

### If Any Table is Missing RLS:

```sql
-- Enable RLS on table
ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;

-- Create policy to restrict to user's own data
CREATE POLICY "Users can manage their own children"
  ON public.children
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Repeat for each table with user_id field
```

**Tables that need RLS template:**
```sql
-- For each table, run:
ALTER TABLE public.[table_name] ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users own data" ON public.[table_name]
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

---

## 2️⃣ **Enable Security Headers in Production**

### Option A: If hosting on Vercel

Create `vercel.json`:
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=31536000; includeSubDomains; preload"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        },
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' *.stripe.com *.supabase.co; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' *.supabase.co *.stripe.com *.googleapis.com *.google.com"
        }
      ]
    }
  ]
}
```

### Option B: If hosting on Netlify

Create `netlify.toml`:
```toml
[[headers]]
  for = "/*"
  [headers.values]
    Strict-Transport-Security = "max-age=31536000; includeSubDomains; preload"
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "DENY"
    X-XSS-Protection = "1; mode=block"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Content-Security-Policy = "default-src 'self'; script-src 'self' *.stripe.com *.supabase.co; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' *.supabase.co *.stripe.com *.googleapis.com *.google.com"
```

### Option C: If hosting on own server (Node.js)

```typescript
// server.ts or middleware
import express from 'express';
const app = express();

// Security headers
app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', 
    "default-src 'self'; script-src 'self' *.stripe.com *.supabase.co; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' *.supabase.co *.stripe.com *.googleapis.com *.google.com");
  next();
});
```

---

## 3️⃣ **Verify HTML Sanitization**

### Check innerHTML usage:

```bash
# Run in VS Code terminal
grep -r "innerHTML" src/app --include="*.html" --include="*.ts"
```

### For each match, verify:

✅ **SAFE patterns:**
```typescript
// Hardcoded strings (safe)
const icon = `<svg>...</svg>`;
this.sanitizer.bypassSecurityTrustHtml(icon);

// Data binding with auto-escape (safe)
<p>{{ userText }}</p>
```

❌ **UNSAFE patterns (DO NOT USE):**
```typescript
// User input directly into innerHTML (VULNERABLE)
<p [innerHTML]="userInput"></p>

// String concatenation with user data (VULNERABLE)
const html = `<div>${userInput}</div>`;
this.sanitizer.bypassSecurityTrustHtml(html);
```

### How to fix unsafe patterns:
```typescript
// ❌ UNSAFE
<p [innerHTML]="userMessage"></p>

// ✅ SAFE
<p>{{ userMessage }}</p>

// If you need HTML rendering, use DomSanitizer:
// ✅ SAFE (explicit sanitization)
<p [innerHTML]="sanitizer.sanitize(SecurityContext.HTML, userMessage)"></p>
```

---

## 4️⃣ **Verify No Sensitive Data in localStorage**

Run in browser console:
```javascript
// Check what's stored
Object.keys(localStorage).forEach(key => {
  console.log(`${key}: ${localStorage.getItem(key).substring(0, 50)}...`);
});
```

### Expected safe values:
```
✅ breastfeedingNotificationInterval: "30"
✅ medicationNotificationMinutesBefore: "10"
✅ leftBreastFlowRate: "45"
✅ optional_vaccines: "{...vaccine data}"
✅ medicines__[userId]: "{...medicine data}"
```

### ❌ NOT FOUND (good sign):
```
❌ authToken/auth_token
❌ access_token
❌ session
❌ password
❌ secret
```

---

## 5️⃣ **Stripe Security Verification**

### ✅ What's already correct:

1. **API Keys properly segregated**
   - Public key for frontend: NOT stored in code (Stripe script handles it)
   - Secret key for backend: In Supabase secrets ✅

2. **Webhook validation**
   - Verify in `supabase/functions/stripe-webhook/index.ts`:
   ```typescript
   // Verify signature
   const sig = crypto.subtle.verify(
     'HMAC',
     key,
     signature,
     new TextEncoder().encode(body)
   );
   ```

3. **Checkout session security**
   - Verify in `supabase/functions/create-checkout/index.ts`:
   ```typescript
   // Token validation happens at Edge Function level
   if (!stripe) {
     return new Response("Stripe secret missing", { status: 500 });
   }
   ```

### ⚠️ To verify in production:

```bash
# Confirm webhook secret is set in Supabase:
supabase secrets list

# Should show:
# STRIPE_SECRET_KEY       = sk_live_...
# STRIPE_WEBHOOK_SECRET   = whsec_...
```

---

## 6️⃣ **Google OAuth Security**

### ✅ Verification:

1. **Client ID is public** (by design) ✓
2. **Redirect URI matches Google Cloud setup** (verify in Google Console)
3. **No client secret in frontend** ✓
4. **PKCE flow used** (Supabase handles automatically) ✓

### To verify in Google Cloud Console:
```
1. Go to console.cloud.google.com
2. Select your project
3. OAuth 2.0 > Credentials
4. Find your OAuth 2.0 Client ID
5. Verify Authorized redirect URIs include:
   - https://yourdomain.com/auth/callback
   - https://yourdomain.com
```

---

## 7️⃣ **HTTPS/SSL Verification**

### Production requirement:
```bash
# Test your domain
curl -I https://yourdomain.com

# Should show:
# HTTP/2 200
# Strict-Transport-Security: max-age=...
```

### In `angular.json`, ensure:
```json
{
  "projects": {
    "bebelulMeu": {
      "architect": {
        "build": {
          "configurations": {
            "production": {
              "baseHref": "/",
              "optimization": true,
              "aot": true
            }
          }
        }
      }
    }
  }
}
```

---

## 📋 Implementation Checklist

Priority: **DO BEFORE PRODUCTION**

- [ ] Run RLS verification SQL query
- [ ] Enable RLS on all tables missing it
- [ ] Add security headers (Vercel/Netlify/server config)
- [ ] Verify innerHTML safety (no user input)
- [ ] Confirm HTTPS enabled
- [ ] Test Google OAuth redirect URIs
- [ ] Verify Stripe webhook signature validation
- [ ] Run through browser console localStorage check

Priority: **NICE TO HAVE**

- [ ] Set up monitoring/alerts for auth failures
- [ ] Add rate limiting to Edge Functions
- [ ] Implement audit logging for sensitive operations
- [ ] Enable 2FA option for users
- [ ] Add encrypted backup functionality

---

## 🧪 Testing Commands

### Test RLS (as authenticated user):
```typescript
// This should work (own data)
const { data, error } = await supabase
  .from('children')
  .select()
  .eq('user_id', currentUserId);

// This should fail (other user's data) - RLS prevents it
const { data, error } = await supabase
  .from('children')
  .select()
  .eq('user_id', someOtherUserId);
```

### Test CSP headers:
```bash
# Check if CSP header exists
curl -I https://yourdomain.com | grep -i "Content-Security-Policy"
```

### Test XSS protection:
```javascript
// In browser console, verify that user input is escaped
const test = `<script>alert('xss')</script>`;
// If it renders as text (not executed), XSS protection is working ✅
```

---

## 📚 Resources

- [Supabase Security Guide](https://supabase.com/docs/guides/auth/securing-your-app)
- [Angular Security Best Practices](https://angular.io/guide/security)
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [Stripe Security Docs](https://stripe.com/docs/security)

---

**Last Updated:** January 2025  
**Next Review:** After RLS verification
