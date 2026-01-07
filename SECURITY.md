# 🔒 Ghid de Securitate - Bebelul Meu

Acest document descrie măsurile de securitate implementate în aplicație și instrucțiunile de deployment.

## 📋 Cuprins

1. [Măsuri de Securitate Implementate](#măsuri-de-securitate-implementate)
2. [Configurare Environment Variables](#configurare-environment-variables)
3. [Deployment în Producție](#deployment-în-producție)
4. [Securizarea Datelor Medicale](#securizarea-datelor-medicale)
5. [Rate Limiting](#rate-limiting)
6. [CSRF Protection](#csrf-protection)
7. [Content Security Policy](#content-security-policy)
8. [Backup și Recovery](#backup-și-recovery)

## 🛡️ Măsuri de Securitate Implementate

### 1. Environment Variables pentru Chei API

**Problema rezolvată:** Chei API hard-coded în cod  
**Soluție:** Sistem centralizat de configurare

**Fișiere modificate:**
- `src/app/config/env.config.ts` - Configurare centralizată
- `src/environments/environment.ts` - Folosește EnvConfig
- `src/app/services/google-drive.service.ts` - Folosește environment variables

**Deployment:**
```bash
# Creează .env.local cu valorile tale
cp .env.example .env.local

# Editează .env.local cu cheile reale
# IMPORTANTE: Nu comite niciodată .env.local în Git!
```

### 2. Criptare pentru localStorage

**Problema rezolvată:** Date medicale sensibile stocate în clar  
**Soluție:** Serviciu de criptare AES-GCM

**Fișiere create:**
- `src/app/core/encryption.service.ts` - Serviciu de criptare
- `src/app/services/secure-storage.service.ts` - Wrapper pentru localStorage criptat

**Utilizare:**
```typescript
// În loc de localStorage direct
// GREȘIT: localStorage.setItem('data', JSON.stringify(sensitiveData));

// CORECT: Folosește SecureStorageService
import { SecureStorageService } from './services/secure-storage.service';

await this.secureStorage.setItem('data', sensitiveData);
const data = await this.secureStorage.getItem('data');
```

**Date care TREBUIE criptate:**
- ✅ Informații medicale (tratamente, medicamente, doze)
- ✅ Tokenuri de autentificare (Google Drive, etc.)
- ✅ Date personale ale copiilor
- ✅ Măsurători corporale

**Date care NU necesită criptare:**
- ❌ Preferințe UI (tema, limba)
- ❌ Cache temporar non-sensibil
- ❌ Flag-uri de stare publice

### 3. Content Security Policy (CSP) Îmbunătățită

**Problema rezolvată:** `unsafe-inline` și `unsafe-eval` permit XSS  
**Soluție:** CSP strict fără unsafe directives

**Fișier modificat:** `src/web.config`

**CSP Headers:**
```
Content-Security-Policy: 
  default-src 'self'; 
  script-src 'self' https://js.stripe.com https://accounts.google.com/gsi/client; 
  style-src 'self' https://fonts.googleapis.com; 
  connect-src 'self' https://*.supabase.co https://api.stripe.com https://accounts.google.com https://www.googleapis.com;
  upgrade-insecure-requests;
```

**Verificare CSP:**
1. Deschide DevTools în browser
2. Caută erori CSP în Console
3. Ajustează CSP dacă servicii noi sunt blocate

### 4. Rate Limiting

**Problema rezolvată:** Lipsă protecție împotriva abuse  
**Soluție:** Middleware de rate limiting în Edge Functions

**Fișiere create:**
- `supabase/functions/_shared/rate-limit.ts` - Middleware rate limiting
- `supabase/functions/create-checkout/index.ts` - Implementare exemplu

**Configurare:**
```typescript
// 5 cereri per minut per IP
const rateLimit = checkRateLimit(identifier, { 
  maxRequests: 5, 
  windowMs: 60 * 1000 
});
```

**Limite recomandate:**
- Checkout/Payment: 5 cereri/min
- Login/Auth: 10 cereri/min
- Data sync: 20 cereri/min
- Read operations: 60 cereri/min

### 5. CSRF Protection

**Problema rezolvată:** Vulnerabilitate la CSRF pe operații critice  
**Soluție:** Token-uri CSRF cu semnătură HMAC

**Fișiere create:**
- `supabase/functions/_shared/csrf.ts` - Validare CSRF server-side
- `src/app/services/csrf.service.ts` - Management token-uri client-side

**Utilizare în Edge Functions:**
```typescript
import { validateCSRF } from "../_shared/csrf.ts";

// În handler
const csrfCheck = await validateCSRF(req, userId, corsHeaders);
if (!csrfCheck.valid) {
  return csrfCheck.response!;
}
```

### 6. Dependențe Actualizate

**Problema rezolvată:** Vulnerabilități în npm packages  
**Soluție:** `npm audit fix` + monitoring continuu

**Vulnerabilități fixate:**
- ✅ qs: DoS via memory exhaustion (HIGH)
- ✅ @cypress/request: Multiple vulnerabilities (HIGH)
- ⚠️ @modelcontextprotocol/sdk: ReDoS (necesită update breaking change)

## 🔧 Configurare Environment Variables

### Dezvoltare Locală

1. Copiază fișierul exemplu:
```bash
cp .env.example .env.local
```

2. Completează cu valorile tale:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key

GOOGLE_CLIENT_ID=your-google-client-id

# Multiple Stripe Price IDs pentru diferite planuri
STRIPE_PRICE_ID_MONTHLY=price_monthly_xxx
STRIPE_PRICE_ID_YEARLY=price_yearly_xxx
STRIPE_PRICE_ID_LIFETIME=price_lifetime_xxx

ENABLE_ANALYTICS=false
ENABLE_ERROR_TRACKING=false
```

### Producție (Azure/Netlify/Vercel)

#### Azure Static Web Apps
```bash
# În Azure Portal > Configuration > Application settings
az staticwebapp appsettings set \
  --name bebelul-meu \
  --setting-names \
    SUPABASE_URL=https://xxx.supabase.co \
    SUPABASE_ANON_KEY=xxx \
    GOOGLE_CLIENT_ID=xxx \
    STRIPE_PRICE_ID=xxx
```

#### Netlify
```bash
# În Netlify UI > Site settings > Environment variables
# SAU prin netlify.toml:
[build.environment]
  SUPABASE_URL = "https://xxx.supabase.co"
  SUPABASE_ANON_KEY = "xxx"
```

#### Vercel
```bash
# În Vercel UI > Settings > Environment Variables
# SAU prin CLI:
vercel env add SUPABASE_URL production
vercel env add SUPABASE_ANON_KEY production
```

## 🚀 Deployment în Producție

### Pre-deployment Checklist

- [ ] ✅ Toate cheile API sunt în environment variables
- [ ] ✅ CSP headers sunt configurate corect
- [ ] ✅ Rate limiting este activ pe toate Edge Functions
- [ ] ✅ CSRF protection este activată
- [ ] ✅ `npm audit` nu arată vulnerabilități critice
- [ ] ✅ Build producție rulează fără erori
- [ ] ✅ HTTPS este forțat
- [ ] ✅ Backup-uri automate sunt configurate

### Build Producție

```bash
# Build cu environment de producție
npm run build

# Verifică dimensiunea bundle-ului
ls -lh dist/bebelul-meu/browser/

# Test local cu build de producție
npx http-server dist/bebelul-meu/browser -p 8080
```

### Deploy Edge Functions

```bash
# Deploy toate funcțiile
supabase functions deploy

# Deploy funcții individuale
supabase functions deploy create-checkout
supabase functions deploy stripe-webhook

# Verifică că sunt live
supabase functions list
```

### Setare Secrets în Supabase

```bash
# Stripe
supabase secrets set STRIPE_SECRET_KEY=sk_live_xxx
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_xxx
supabase secrets set STRIPE_PRICE_ID=price_xxx

# CSRF
supabase secrets set CSRF_SECRET=$(openssl rand -hex 32)

# VAPID pentru notificări
supabase secrets set VAPID_PUBLIC_KEY=xxx
supabase secrets set VAPID_PRIVATE_KEY=xxx
supabase secrets set VAPID_SUBJECT=mailto:admin@bebelu.app

# Frontend Origins
supabase secrets set FRONTEND_ORIGINS=https://bebelu.app,https://www.bebelu.app
```

## 🔐 Securizarea Datelor Medicale

### Conformitate GDPR

**Obligatoriu pentru aplicații cu date medicale:**

1. **Politică de confidențialitate** (privacy policy)
   - Trebuie să explice ce date colectezi
   - Cum sunt folosite
   - Cât timp sunt păstrate
   - Drepturile utilizatorilor

2. **Consimțământ explicit**
   - Utilizatorii trebuie să accepte termenii
   - Checkbox-uri pre-bifate sunt INTERZISE

3. **Dreptul la ștergere** ("Right to be forgotten")
   - ✅ Implementat în `supabase/functions/delete-account`
   - Șterge toate datele utilizatorului

4. **Export date** (data portability)
   - Permite utilizatorilor să-și descarce toate datele
   - ✅ Implementat în funcționalitatea Export PDF

### Criptare Date Medicale

**Date care TREBUIE criptate:**
```typescript
// Exemple de date sensibile
interface SensitiveData {
  childName: string;           // ✅ Criptează
  birthDate: string;           // ✅ Criptează
  measurements: Measurement[]; // ✅ Criptează
  treatments: Treatment[];     // ✅ Criptează
  vaccines: Vaccine[];         // ✅ Criptează
}

// Utilizare SecureStorageService
await secureStorage.setItem('child_data', childData);
```

### Backup și Sincronizare

**Google Drive Sync:**
- Tokenuri stocate criptat în SecureStorageService
- Date sincronizate sunt în format criptat
- Nu stoca parole în localStorage niciodată

**Backup local:**
```typescript
// Export criptat periodic
async function backupData() {
  const data = await secureStorage.getItem('all_data');
  const encrypted = await encryption.encrypt(JSON.stringify(data));
  // Salvează encrypted într-un fișier
}
```

## 🚨 Monitorizare și Alerting

### Logging Securitate

**Ce să loghezi:**
- ✅ Tentative de autentificare eșuate
- ✅ Rate limit exceeded events
- ✅ CSRF validation failures
- ✅ Erori de criptare/decriptare
- ❌ NU loga date medicale sau PII

**Implementare în Edge Functions:**
```typescript
console.error('[SECURITY] Rate limit exceeded:', { 
  ip: identifier, 
  endpoint: '/create-checkout',
  timestamp: new Date().toISOString()
});
```

### Monitorizare Supabase

1. **Auth Events** - Monitorizează login-uri suspecte
2. **Database Activity** - Alertă pentru queries anormale
3. **Edge Function Errors** - Track erori în funcții

## 🔄 Actualizări și Maintenance

### Verificări Lunare

```bash
# 1. Check pentru vulnerabilități
npm audit

# 2. Update dependențe minor/patch
npm update

# 3. Check dependențe outdated
npm outdated

# 4. Test complet
npm test
npm run e2e
```

### Procedură Update Major

1. Citește changelog-ul pachetului
2. Testează pe branch separat
3. Rulează teste automate
4. Deploy pe staging environment
5. Test manual complet
6. Deploy producție cu rollback plan

## 📞 Contact Securitate

Pentru raportare vulnerabilități: security@bebelu.app

**Bug Bounty:** În curs de configurare

## 📚 Resurse Utile

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Angular Security Guide](https://angular.io/guide/security)
- [Supabase Security Best Practices](https://supabase.com/docs/guides/auth)
- [GDPR Compliance Checklist](https://gdpr.eu/checklist/)
- [Content Security Policy Reference](https://content-security-policy.com/)

---

**Ultima actualizare:** 7 Ianuarie 2026  
**Versiune document:** 1.0.0
