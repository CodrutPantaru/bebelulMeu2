# Supabase Edge Functions - Secure Deployment Guide

## ⚠️ CRITICAL SECURITY WARNING

**NEVER deploy functions with `--no-jwt-verification` flag!**

## Why `--no-jwt-verification` is dangerous

When you deploy with `--no-jwt-verification`, Supabase Edge Functions do **NOT** validate JWT signatures. This allows attackers to:

1. **Modify JWT tokens** - Change user IDs, roles, metadata without detection
2. **Bypass authentication** - Create fake JWTs that appear valid
3. **Access other users' data** - Impersonate any user by changing the `sub` claim
4. **Get premium features for free** - Alter subscription status in JWT claims

### Real attack example (FIXED in current code)
```typescript
// Attacker modifies JWT to contain: { sub: "victim-user-id" }
// Old vulnerable code would accept this without verification:
const { data: { user } } = await supabase.auth.getUser(); // ❌ Only reads JWT, doesn't validate!
// Result: Attacker can create checkout sessions for other users
```

## Secure Deployment Command

```bash
# ✅ CORRECT - Use default JWT verification
supabase functions deploy

# ✅ CORRECT - Deploy specific function
supabase functions deploy create-checkout

# ❌ NEVER USE THIS
supabase functions deploy --no-jwt-verification
```

## How we protect against JWT tampering

All payment-related functions now use **service role key** for cryptographic JWT validation:

```typescript
// ✅ SECURE - Service role validates JWT signature
const userResp = await fetch(`${projectUrl}/auth/v1/user`, {
  method: "GET",
  headers: { 
    Authorization: authHeader,
    apikey: serviceRoleKey // Cryptographically validates JWT signature
  },
});
```

### Additional protections implemented:

1. **Database verification** - Check subscription status from `app_metadata` (source of truth)
2. **User validation** - Verify authenticated user matches requested user
3. **Service role validation** - Use service role key to validate JWT signatures
4. **Rate limiting** - Prevent brute force attacks

## Protected Functions

The following functions are secured against JWT tampering:

- ✅ `create-checkout` - Creates Stripe checkout sessions
- ✅ `create-portal-session` - Creates billing portal sessions  
- ✅ `start-trial` - Starts free trial
- ✅ `delete-account` - Deletes user accounts
- ⚠️ `stripe-webhook` - Validates via Stripe signature (webhook secret)

## Deployment Checklist

Before deploying:

- [ ] Remove `--no-jwt-verification` from all deployment scripts
- [ ] Verify `SERVICE_ROLE_KEY` is set in Supabase dashboard
- [ ] Test with real JWT tokens (not tampered)
- [ ] Monitor Supabase logs for authentication errors
- [ ] Set up alerts for 401/403 errors

## Environment Variables Required

```bash
PROJECT_URL=https://your-project.supabase.co
ANON_KEY=your-anon-key
SERVICE_ROLE_KEY=your-service-role-key  # Required for secure validation!
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

## Testing Security

### Test 1: Tampered JWT should fail
```bash
# Try to create checkout with modified JWT
curl -X POST https://your-project.supabase.co/functions/v1/create-checkout \
  -H "Authorization: Bearer FAKE_OR_MODIFIED_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priceId": "price_xxx"}'

# Expected: 401 Unauthorized
```

### Test 2: Valid JWT should work
```bash
# Use real JWT from Supabase auth
curl -X POST https://your-project.supabase.co/functions/v1/create-checkout \
  -H "Authorization: Bearer REAL_VALID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priceId": "price_xxx"}'

# Expected: 200 OK with checkout URL
```

## Incident Response

If someone bypassed authentication:

1. **Immediately revoke compromised sessions**
   ```sql
   -- In Supabase SQL Editor
   SELECT auth.sign_out_user(id) FROM auth.users WHERE email = 'compromised@user.com';
   ```

2. **Check Stripe for unauthorized subscriptions**
   - Go to Stripe Dashboard → Subscriptions
   - Filter by recent subscriptions
   - Cancel fraudulent subscriptions

3. **Review function logs**
   ```bash
   supabase functions logs create-checkout --limit 100
   ```

4. **Update app_metadata to revoke premium**
   ```typescript
   await supabase.auth.admin.updateUserById(userId, {
     app_metadata: { plan: 'free', plan_status: 'canceled' }
   });
   ```

## Questions?

Contact: bebelulmeu.ro@gmail.com
