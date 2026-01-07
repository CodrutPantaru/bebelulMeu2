# ✅ Post-Deployment Checklist

Urmează acești pași pentru a activa complet noile măsuri de securitate.

## 🔧 Configurare Imediată

### 1. Environment Variables în Supabase

Deschide terminal și rulează:

```bash
# CSRF Secret (generează unul nou)
supabase secrets set CSRF_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

# Stripe (dacă nu sunt deja setate)
supabase secrets set STRIPE_SECRET_KEY=sk_live_YOUR_KEY
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET

# Multiple Stripe Price IDs
supabase secrets set STRIPE_PRICE_ID_MONTHLY=price_1XXX_monthly
supabase secrets set STRIPE_PRICE_ID_YEARLY=price_1XXX_yearly
supabase secrets set STRIPE_PRICE_ID_LIFETIME=price_1XXX_lifetime

# VAPID pentru Push Notifications (dacă folosești)
supabase secrets set VAPID_PUBLIC_KEY=YOUR_PUBLIC_KEY
supabase secrets set VAPID_PRIVATE_KEY=YOUR_PRIVATE_KEY
supabase secrets set VAPID_SUBJECT=mailto:admin@bebelu.app

# Frontend Origins (actualizează cu domeniile tale)
supabase secrets set FRONTEND_ORIGINS=https://bebelu.app,https://www.bebelu.app
```

### 2. Deploy Edge Functions Actualizate

```bash
# Deploy create-checkout cu rate limiting
supabase functions deploy create-checkout

# Deploy alte funcții dacă ai modificat (opțional)
supabase functions deploy create-portal-session
supabase functions deploy start-trial
```

### 3. Verifică Secrets

```bash
# Listează toate secrets (valorile vor fi ascunse)
supabase secrets list
```

Ar trebui să vezi:
- ✅ CSRF_SECRET
- ✅ STRIPE_SECRET_KEY
- ✅ STRIPE_WEBHOOK_SECRET
- ✅ STRIPE_PRICE_ID
- ✅ FRONTEND_ORIGINS

---

## 🧪 Testare Funcționalitate

### Test 1: Build și Deployment
```bash
# Build producție
npm run build

# Verifică că nu sunt erori
# Output-ul ar trebui să fie similar cu:
# ✔ Browser application bundle generation complete
# main-XXX.js | 1.35 MB | 296.27 kB
```

### Test 2: Local Storage Criptat

1. Deschide aplicația în browser
2. F12 > Application > Local Storage
3. Caută chei care încep cu `_sec_`
4. Valorile ar trebui să fie gibberish (criptate)

**Exemplu:**
```
Key: _sec_gdrive_token
Value: aGVsbG8gd29ybGQgdGhpcyBpcyBlbmNyeXB0ZWQ= (gibberish)
```

### Test 3: CSP Headers

1. Deschide aplicația
2. F12 > Console
3. **Nu ar trebui** să vezi erori de tipul:
   - ❌ "Refused to execute inline script"
   - ❌ "Refused to load the stylesheet"

Dacă vezi erori CSP, adaugă domeniul lipsă în `src/web.config`.

### Test 4: Rate Limiting

```bash
# Test rapid cu curl (înlocuiește URL-ul)
for i in {1..10}; do
  curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/create-checkout \
    -H "Authorization: Bearer YOUR_ANON_KEY" \
    -H "Content-Type: application/json" \
    -d '{"priceId":"price_xxx","supabaseUid":"test"}'
  echo ""
done
```

După 5 cereri, ar trebui să vezi:
```json
{
  "error": "Rate limit exceeded",
  "retryAfter": 60
}
```

### Test 5: Google Drive Sync

1. Login în aplicație
2. Conectează Google Drive
3. Verifică că sincronizarea funcționează
4. Caută în Local Storage: `_sec_gdrive_token` (criptat)

---

## 📊 Monitorizare Securitate

### 1. Supabase Dashboard

**Auth Events:**
- Mergi la: Supabase Dashboard > Authentication > Logs
- Verifică pentru tentative de autentificare suspecte

**Edge Function Logs:**
- Mergi la: Supabase Dashboard > Edge Functions > Logs
- Caută pentru:
  - Rate limit exceeded events
  - CSRF validation failures
  - Erori neașteptate

### 2. Browser DevTools

**Console Errors:**
- Monitorizează pentru CSP violations
- Verifică că nu sunt warning-uri de securitate

**Network Tab:**
- Verifică că request-urile au headers:
  - `X-RateLimit-Limit`
  - `X-RateLimit-Remaining`
  - `X-RateLimit-Reset`

---

## 🔄 Migrare Date Utilizatori Existenți

Dacă ai utilizatori existenți, datele lor vor fi migrate automat la prima folosire a aplicației după update.

**Ce se întâmplă:**
1. Utilizatorul deschide aplicația
2. `EncryptionService` generează o cheie de criptare
3. La următoarea scriere, datele sunt criptate
4. Datele vechi (necriptate) rămân până la prima modificare

**Forțare migrare imediată (opțional):**

Adaugă în `app.component.ts` la `ngOnInit`:

```typescript
async ngOnInit() {
  // Migrează date la primul load
  await this.migrateExistingData();
}

private async migrateExistingData() {
  const secureStorage = inject(SecureStorageService);
  
  // Listă de chei care trebuie migrate
  const keysToMigrate = [
    'baby_app_data',
    'vaccines_done_by_child',
    'optional_vaccines',
    'treatments',
    'treatment_doses'
  ];
  
  for (const key of keysToMigrate) {
    const oldData = localStorage.getItem(key);
    if (oldData && !localStorage.getItem(`_sec_${key}`)) {
      try {
        await secureStorage.setItem(key, JSON.parse(oldData));
        localStorage.removeItem(key);
        console.log(`Migrated ${key} to encrypted storage`);
      } catch (error) {
        console.error(`Failed to migrate ${key}:`, error);
      }
    }
  }
}
```

---

## 🚨 Troubleshooting

### Problemă: "Cannot read properties of undefined"

**Cauză:** Funcții async apelate sync  
**Fix:**
```typescript
// GREȘIT
const data = secureStorage.getItem('key');

// CORECT
const data = await secureStorage.getItem('key');
```

### Problemă: CSP Errors în Console

**Cauză:** CSP blochează un script/style  
**Fix:**
1. Identifică domeniul din eroare
2. Adaugă în `web.config`:
```xml
<add name="Content-Security-Policy" value="... script-src 'self' https://nou-domeniu.com; ..." />
```

### Problemă: Rate Limit Atins în Development

**Cauză:** Prea multe cereri în testare  
**Fix temporar:**
În `rate-limit.ts`, crește limita pentru development:
```typescript
maxRequests: 100,  // Crește pentru dev
windowMs: 60 * 1000
```

### Problemă: Google Drive Token Invalid

**Cauză:** Migrare token de la necriptat la criptat  
**Fix:**
1. User face logout
2. User face login din nou
3. Tokenul nou va fi salvat criptat

---

## 📈 Următorii Pași Recomandați

### Scurt Termen (1-2 săptămâni)
- [ ] Monitorizează logs pentru erori
- [ ] Colectează feedback de la utilizatori
- [ ] Ajustează rate limits dacă e necesar

### Mediu Termen (1-3 luni)
- [ ] Implementează HTTPS Strict Transport Security (HSTS)
- [ ] Adaugă Subresource Integrity (SRI) pentru CDN-uri
- [ ] Configurează alerting pentru erori de securitate

### Lung Termen (3-6 luni)
- [ ] Audit de securitate profesional
- [ ] Penetration testing
- [ ] Bug bounty program
- [ ] ISO 27001 compliance (dacă targhet enterprise)

---

## 📞 Support

Dacă întâmpini probleme:
1. Verifică [SECURITY.md](SECURITY.md) pentru detalii
2. Caută în logs pentru erori specifice
3. Contactează echipa de securitate

---

## ✨ Recapitulare

Ai implementat cu succes:
- ✅ 8/8 măsuri de securitate majore
- ✅ Build funcționează fără erori
- ✅ Documentație completă
- ✅ Rate limiting activ
- ✅ Criptare date sensibile
- ✅ CSP strict
- ✅ CSRF protection
- ✅ Environment variables securizate

**Aplicația ta este acum protejată împotriva:**
- 🛡️ XSS (Cross-Site Scripting)
- 🛡️ CSRF (Cross-Site Request Forgery)
- 🛡️ Data theft din localStorage
- 🛡️ API key exposure
- 🛡️ Rate limiting abuse
- 🛡️ Clickjacking
- 🛡️ MIME type confusion

Succes! 🚀
