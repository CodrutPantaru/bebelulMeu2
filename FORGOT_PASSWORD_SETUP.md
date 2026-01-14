# 🔐 Forgot Password Setup - Supabase Configuration

## Overview
The forgot password functionality is now integrated into the application. Here's what you need to do to complete the setup:

## ✅ What's Implemented

### Frontend Components
1. **Forgot Password Page** (`/forgot-password`)
   - Email input with validation
   - Toast notifications
   - Success state with email confirmation message
   - Auto-redirect to login after 3 seconds

2. **Reset Password Page** (`/reset-password`)
   - New password and confirm password fields
   - Password match validation
   - Success state with confirmation
   - Auto-redirect to login after 3 seconds

3. **Login Page Updates**
   - "Ai uitat parola?" link in login form (only visible in login mode)
   - Seamless navigation to forgot password flow

### Backend Methods in AuthService
```typescript
// Send recovery email
async requestPasswordReset(email: string)

// Update password after reset
async updatePassword(newPassword: string)
```

### Routes
- `/forgot-password` - Forgot password form
- `/reset-password` - Reset password form (auto-accessed via email link)

## 🔧 Supabase Configuration Required

### 1. Enable Email Auth in Supabase
1. Go to **Supabase Dashboard** → Your Project
2. Navigate to **Authentication** → **Providers**
3. Ensure **Email** provider is enabled
4. Click on Email provider settings

### 2. Configure Reset Password Email Template
1. Go to **Authentication** → **Email Templates**
2. Click on **Reset Password Template**
3. Update the email template with:

#### Recommended Template:
```html
<h2>Resetează-ți parola</h2>
<p>Apasă pe link-ul de mai jos pentru a-ți reseta parola:</p>
<a href="{{ .ConfirmationURL }}">Resetează parola</a>
<p>Sau copiază și paste link-ul în browserul tău:</p>
<p>{{ .ConfirmationURL }}</p>
<p>Acest link expiră în 24 de ore.</p>
```

### 3. Update Redirect URL (IMPORTANT)
1. In Supabase Dashboard → **Authentication** → **URL Configuration**
2. Under "Redirect URLs for OAuth" or "Allowed redirect URLs", add:
   ```
   http://localhost:4200/reset-password
   http://localhost:4200/reset-password/
   https://bebelu.app/reset-password
   https://www.bebelu.app/reset-password
   https://bebelu.app/reset-password/
   https://www.bebelu.app/reset-password/
   ```

### 4. For Android App (if needed)
In `capacitor.config.ts`, the app already handles deep linking:
```typescript
// The reset password link should redirect to /reset-password
// Capacitor will handle the navigation
```

### 5. SMTP Configuration (Optional but Recommended)
For production, configure SMTP in Supabase to use your own email:
1. Go to **Authentication** → **Email**
2. Toggle "Enable Custom SMTP"
3. Add your email provider credentials (Gmail, SendGrid, etc.)

#### Example with Gmail:
- **Host**: smtp.gmail.com
- **Port**: 587
- **Username**: your-email@gmail.com
- **Password**: App Password (generate in Google Account)
- **From Email**: noreply@bebelu.app or your-email@gmail.com

## 🧪 Testing the Flow

### Local Testing:
1. Click "Ai uitat parola?" in login form
2. Enter test email
3. Check Supabase console for email logs (if using default template)
4. For testing without real email, use Supabase test email

### Production Testing:
1. Use real email address
2. Check inbox for reset password email
3. Click link in email
4. Should redirect to `/reset-password` with token
5. Enter new password and submit
6. Redirect to login
7. Login with new password

## ⚙️ Code Flow

```
User → /forgot-password
         ↓
    Enters email
         ↓
    ForgotPasswordComponent calls AuthService.requestPasswordReset()
         ↓
    AuthService calls supabase.auth.resetPasswordForEmail()
         ↓
    Supabase sends email with reset link to /reset-password
         ↓
    User clicks link in email (contains token in URL)
         ↓
    Browser redirects to /reset-password?access_token=xxx&type=recovery
         ↓
    Supabase client auto-detects token and creates session
         ↓
    ResetPasswordComponent displays password form
         ↓
    User enters new password
         ↓
    ResetPasswordComponent calls AuthService.updatePassword()
         ↓
    AuthService calls supabase.auth.updateUser({ password: newPassword })
         ↓
    User redirected to /login
         ↓
    User logs in with new password ✅
```

## 🚨 Important Notes

### Security Considerations:
1. **Tokens expire in 24 hours** (Supabase default, configurable)
2. **Password reset requires valid session** - token must be present
3. **Password is hashed** - Supabase uses bcrypt automatically
4. **No rate limiting on reset requests** - Consider adding if needed
   - Option: Implement in a Supabase Edge Function
   - Template: `supabase/functions/request-password-reset/`

### Email Configuration:
- Default: Uses Supabase's demo SMTP (limited, may go to spam)
- Better: Configure custom SMTP with SendGrid, AWS SES, or Gmail
- Best for production: Use professional email service with high deliverability

### Mobile App (Android/iOS):
The Capacitor config already handles email links:
- Links to `/reset-password` will automatically redirect
- App opens instead of browser (if configured)
- Session is maintained

## 📋 Checklist for Production

- [ ] Enable Email auth in Supabase
- [ ] Configure Reset Password email template
- [ ] Add redirect URLs to Supabase auth config
- [ ] Configure custom SMTP (optional but recommended)
- [ ] Test forgot password flow locally
- [ ] Test with real email address
- [ ] Deploy to production
- [ ] Test forgot password on production domain
- [ ] Monitor email delivery (check spam folder)
- [ ] Set up email notification for reset requests (optional)

## 🔗 Useful Links

- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
- [Reset Password Email Template](https://supabase.com/docs/guides/auth/authentication-deep-dive#password-recovery)
- [Email Templates in Supabase](https://supabase.com/docs/guides/auth/emails/email-templates)
- [SMTP Configuration](https://supabase.com/docs/guides/auth/emails/email-configuration)

## 🆘 Troubleshooting

### Email not received:
1. Check spam folder
2. Verify Supabase SMTP configuration
3. Check email template syntax
4. Enable custom SMTP if using production

### Reset link not working:
1. Ensure redirect URL is in Supabase allowlist
2. Check if link is expired (24 hours)
3. Verify token is present in URL
4. Check browser console for errors

### Password update fails:
1. Ensure session is valid (token not expired)
2. Check password requirements (min 6 chars recommended)
3. Verify no special characters causing issues
4. Check Supabase logs for detailed error

## 📧 Questions?

Contact: bebelulmeu.ro@gmail.com
