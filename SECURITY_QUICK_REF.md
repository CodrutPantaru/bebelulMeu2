# 🔒 Security Quick Reference Card

**Printează această pagină și păstreaz-o lângă monitor!**

---

## 🚨 Ce să NU faci NICIODATĂ

```
❌ localStorage.setItem('password', pass)
❌ const API_KEY = 'sk_live_123456'
❌ console.log(userData)
❌ eval(userInput)
❌ innerHTML = userInput
❌ git commit .env.local
```

---

## ✅ Ce să faci ÎNTOTDEAUNA

```typescript
// ✅ Pentru date sensibile
await secureStorage.setItem('data', sensitiveData)

// ✅ Pentru chei API
const apiKey = EnvConfig.supabaseAnonKey

// ✅ Pentru logging (fără PII)
console.log('User action', { action: 'login', timestamp })

// ✅ Pentru HTML dinamic
sanitizer.sanitize(SecurityContext.HTML, html)
```

---

## 📋 Checklist înainte de Commit

```bash
# 1. Verifică că nu sunt chei API
git diff | grep -i "api.*key\|secret\|password"

# 2. Verifică .env files
git status | grep .env

# 3. Rulează audit
npm audit --audit-level=moderate

# 4. Build test
npm run build
```

---

## 🔑 Environment Variables

### Dezvoltare
```bash
# .env.local (NU comite!)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJxxx...
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
STRIPE_PRICE_ID=price_xxx
```

### Producție
```bash
# Supabase Secrets
supabase secrets set STRIPE_SECRET_KEY=sk_live_xxx
supabase secrets set CSRF_SECRET=xxx
supabase secrets set FRONTEND_ORIGINS=https://bebelu.app
```

---

## 🛡️ Când să folosești ce serviciu

### EncryptionService
```typescript
// Pentru criptare/decriptare directă
const encrypted = await encryption.encrypt(data)
const decrypted = await encryption.decrypt(encrypted)
```

### SecureStorageService
```typescript
// Pentru storage persistent
await secureStorage.setItem('key', data)
const data = await secureStorage.getItem('key')
```

### CsrfService
```typescript
// Pentru request-uri critice
const headers = await csrf.getHeaders()
http.post(url, data, { headers })
```

---

## 🚦 Rate Limiting

### Limite Standard
```
Checkout: 5 req/min
Login: 10 req/min
Sync: 20 req/min
Read: 60 req/min
```

### Verificare
```bash
# Test rate limit
for i in {1..10}; do curl -X POST $URL; done
# După 5: HTTP 429 Too Many Requests
```

---

## 🔍 Debugging Securitate

### CSP Violations
```javascript
// Console > Errors
"Refused to load..."
→ Adaugă domeniul în web.config CSP
```

### Criptare Failed
```javascript
// Error: "Encryption failed"
→ Verifică că EncryptionService e inițializat
→ Check console pentru detalii
```

### Rate Limit Hit
```javascript
// HTTP 429
→ Așteaptă timpul din "Retry-After" header
→ Sau crește limite în rate-limit.ts
```

---

## 📞 Emergency Contacts

| Issue | Contact | Action |
|-------|---------|--------|
| Data breach | security@bebelu.app | Immediate |
| CSP blocking | dev@bebelu.app | High |
| Rate limit | devops@bebelu.app | Medium |
| Other | support@bebelu.app | Normal |

---

## 🔐 Password Patterns

### Generate Secure Secrets
```bash
# CSRF Secret (32 bytes)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Random API Key
openssl rand -base64 32

# UUID
node -e "console.log(require('crypto').randomUUID())"
```

---

## ⚡ Quick Commands

```bash
# Audit security
npm audit --audit-level=high

# Check secrets in Git
git secrets --scan

# Update dependencies
npm update && npm audit fix

# Build production
npm run build

# Deploy functions
supabase functions deploy --all

# List secrets
supabase secrets list

# Verify CSP
curl -I https://bebelu.app | grep -i content-security
```

---

## 🎯 Red Flags

Caută în cod pentru:
```bash
# Hard-coded secrets
grep -r "sk_live_\|pk_live_\|api.*key.*=" src/

# Unsafe practices
grep -r "eval\|innerHTML\|dangerouslySetInnerHTML" src/

# PII in logs
grep -r "console.log.*email\|console.log.*phone" src/

# Direct localStorage
grep -r "localStorage\." src/ | grep -v "SecureStorage"
```

---

## 📚 Quick Links

- 📖 Full Guide: [SECURITY.md](SECURITY.md)
- ✅ Checklist: [POST_DEPLOYMENT_CHECKLIST.md](POST_DEPLOYMENT_CHECKLIST.md)
- 📊 Report: [SECURITY_IMPLEMENTATION_REPORT.md](SECURITY_IMPLEMENTATION_REPORT.md)
- 🔧 Setup: `.\setup-security.ps1`

---

## 🎨 Visual Indicators

### localStorage Keys
```
_sec_gdrive_token    ← Encrypted (good)
_enc_key             ← Encryption key (private)
gdrive_token         ← OLD, unencrypted (migrate!)
```

### HTTP Headers
```
✅ X-Content-Type-Options: nosniff
✅ X-Frame-Options: SAMEORIGIN
✅ Content-Security-Policy: ...
✅ X-RateLimit-Remaining: 4
```

---

**Version:** 1.0.0  
**Last Updated:** 7 Ianuarie 2026  
**Revizuiește:** Monthly

---

_"Security is not a product, but a process." - Bruce Schneier_

**🔒 Stay Secure! 🔒**
