# Security Vulnerability Fix - JWT Tampering

## 🔴 CRITICAL: Vulnerability Summary

**Reported:** User bypassed premium paywall by tampering with JWT tokens
**Root Cause:** Functions deployed with `--no-jwt-verification` + insufficient JWT validation
**Impact:** Attackers could grant themselves premium access without payment

## ✅ Fixes Applied

### 1. **Cryptographic JWT Verification** 
Changed all payment-related functions to use **service role key** for JWT validation:

```typescript
// ❌ BEFORE (vulnerable)
const supabase = createClient(projectUrl, anonKey, {
  global: { headers: { Authorization: authHeader } }
});
const { data: { user } } = await supabase.auth.getUser(); // Only reads JWT, no validation!


// ✅ AFTER (secure)
const userResp = await fetch(`${projectUrl}/auth/v1/user`, {
  method: "GET",
  headers: { 
    Authorization: authHeader,
    apikey: serviceRoleKey // Cryptographically validates signature
  },
});
```

### 2. **Database-Level Subscription Verification**
Added checks against `app_metadata` (database source of truth):

```typescript
// Prevent duplicate subscriptions and verify existing status
const { data: fullUser } = await adminClient.auth.admin.getUserById(userId);
const appMeta = fullUser.user?.app_metadata || {};
const isPro = appMeta.plan === "pro" && ["active", "lifetime", "trialing"].includes(appMeta.plan_status);

if (isPro) {
  return new Response(JSON.stringify({ error: "User already has active subscription" }), { 
    status: 409 
  });
}
```

### 3. **Removed Client-Side User Data**
Eliminated `supabaseUid` and `userEmail` parameters from client requests:

```typescript
// ❌ BEFORE (client could send fake IDs)
body: {
  supabaseUid: user.id, // Attacker could change this!
  userEmail: user.email,
  priceId
}

// ✅ AFTER (extracted from validated JWT server-side)
body: {
  priceId // Only send what's needed
}
// Server extracts userId from cryptographically validated JWT
```

### 4. **Updated Functions**

| Function | Status | Changes |
|----------|--------|---------|
| `create-checkout` | ✅ Fixed | Service role validation + DB verification + removed client user params |
| `create-portal-session` | ✅ Fixed | Service role validation |
| `schedule-plan-change` | ✅ Fixed | Service role validation + removed client user params |
| `delete-account` | ✅ Fixed | Service role validation |
| `start-trial` | ✅ Already secure | Already used service role |
| `stripe-webhook` | ✅ N/A | Validates via Stripe signature (not JWT) |

## 🚨 Deployment Requirements

### CRITICAL: Never use `--no-jwt-verification`

```bash
# ✅ CORRECT
supabase functions deploy

# ❌ NEVER DO THIS
supabase functions deploy --no-jwt-verification
```

### Required Environment Variables

Ensure these are set in Supabase Dashboard → Edge Functions → Secrets:

- `SERVICE_ROLE_KEY` - **Required for JWT validation**
- `PROJECT_URL`
- `ANON_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

## 🔍 Testing the Fix

### Test 1: Tampered JWT should fail (401)
```bash
# Create fake JWT with random signature
curl -X POST https://your-project.supabase.co/functions/v1/create-checkout \
  -H "Authorization: Bearer eyJhbGc.FAKE_TOKEN.signature" \
  -H "Content-Type: application/json" \
  -d '{"priceId": "price_xxx"}'

# Expected: {"error": "Invalid authentication"}
```

### Test 2: Valid JWT with existing subscription should fail (409)
```bash
# Use real JWT from a user who already has premium
curl -X POST https://your-project.supabase.co/functions/v1/create-checkout \
  -H "Authorization: Bearer REAL_PRO_USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priceId": "price_xxx"}'

# Expected: {"error": "User already has active subscription"}
```

### Test 3: Valid JWT without subscription should work (200)
```bash
# Use real JWT from free user
curl -X POST https://your-project.supabase.co/functions/v1/create-checkout \
  -H "Authorization: Bearer REAL_FREE_USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priceId": "price_xxx"}'

# Expected: {"url": "https://checkout.stripe.com/..."}
```

## 📋 Post-Fix Checklist

- [ ] Deploy all updated functions
- [ ] Verify `SERVICE_ROLE_KEY` is set in Supabase
- [ ] Test with tampered JWT (should fail)
- [ ] Test with valid JWT (should work)
- [ ] Audit Stripe subscriptions for unauthorized access
- [ ] Revoke premium from users who bypassed payment:
  ```typescript
  await supabase.auth.admin.updateUserById(userId, {
    app_metadata: { plan: 'free', plan_status: 'canceled' }
  });
  ```
- [ ] Cancel fraudulent Stripe subscriptions
- [ ] Set up alerts for 401/403 errors in functions
- [ ] Review function logs for suspicious activity

## 🛡️ Additional Security Measures

1. **Rate Limiting** - Already implemented (5 req/min per IP)
2. **CORS** - Restricted to allowed origins
3. **Service Role Key** - Used for all sensitive operations
4. **Database as Source of Truth** - Always verify subscription status from `app_metadata`
5. **Webhook Validation** - Stripe webhooks use cryptographic signatures

## 📞 Incident Response

If unauthorized premium access is detected:

1. **Immediate:**
   - Revoke user sessions: `supabase.auth.admin.deleteUser(userId)`
   - Cancel Stripe subscription
   - Update app_metadata to `free/canceled`

2. **Investigation:**
   - Check function logs: `supabase functions logs create-checkout --limit 100`
   - Review Stripe events in dashboard
   - Check user creation dates vs subscription dates

3. **Communication:**
   - Document incident
   - Notify affected users if payment data compromised
   - Update security policies

## 📚 References

- [Supabase Edge Functions Security](https://supabase.com/docs/guides/functions/security)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [Stripe Security](https://stripe.com/docs/security)

---

**Status:** ✅ Fixed - Ready for deployment
**Tested:** ⏳ Pending deployment testing
**Deployed:** ⏳ Awaiting deployment
