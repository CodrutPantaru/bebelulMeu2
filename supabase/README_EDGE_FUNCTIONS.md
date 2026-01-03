# Edge Functions - Configurare JWT și Deploy

## ✅ Setup Corect pentru Producție

### Verificare JWT: Manual în Cod

Toate funcțiile noastre verifică JWT **manual în cod**, nu la nivel de platformă. Acest lucru este necesar pentru CORS preflight (OPTIONS).

### Deploy Funcții

```bash
# ✅ SIGUR și NECESAR - JWT verificat manual în cod
supabase functions deploy start-trial --no-verify-jwt
supabase functions deploy create-checkout --no-verify-jwt
supabase functions deploy create-portal-session --no-verify-jwt

# Webhook folosește Stripe signature, nu JWT
supabase functions deploy stripe-webhook

# Funcție internă (cron), nu necesită autentificare utilizator
supabase functions deploy expire-trials
```

## De ce `--no-verify-jwt`?

### ✅ Este SIGUR pentru că:

1. **OPTIONS preflight nu poate avea JWT**
   - Browser-ul trimite OPTIONS fără headers personalizate
   - Platformă Supabase blochează OPTIONS dacă `verify_jwt=true`
   - Rezultat: 503 Service Unavailable

2. **JWT verificat MANUAL în fiecare funcție**
   ```typescript
   // În create-checkout/index.ts, start-trial/index.ts, etc.
   const authHeader = req.headers.get("Authorization");
   if (!authHeader) {
     return new Response(JSON.stringify({ error: "Unauthorized" }), { 
       status: 401, 
       headers: { ...corsHeaders, "Content-Type": "application/json" } 
     });
   }
   
   const supabase = createClient(projectUrl, anonKey, {
     global: { headers: { Authorization: authHeader } }
   });
   
   const { data: { user }, error } = await supabase.auth.getUser();
   if (error || !user) {
     return new Response(JSON.stringify({ error: "Invalid authentication" }), { 
       status: 401, 
       headers: { ...corsHeaders, "Content-Type": "application/json" } 
     });
   }
   ```

3. **User ID validat contra request**
   ```typescript
   // Verificăm că user autentificat corespunde cu request
   if (userId && userId !== supabaseUid) {
     return new Response(JSON.stringify({ error: "User mismatch" }), { 
       status: 403, 
       headers: { ...corsHeaders, "Content-Type": "application/json" } 
     });
   }
   ```

4. **Două straturi de securitate**
   - Verificare JWT (token valid?)
   - Verificare user ID (utilizatorul potrivit?)

## Configurare în config.toml

```toml
[functions.start-trial]
enabled = true
verify_jwt = false  # JWT verificat manual în cod
entrypoint = "./functions/start-trial/index.ts"

[functions.create-checkout]
enabled = true
verify_jwt = false  # JWT verificat manual în cod
entrypoint = "./functions/create-checkout/index.ts"

[functions.create-portal-session]
enabled = true
verify_jwt = false  # JWT verificat manual în cod
entrypoint = "./functions/create-portal-session/index.ts"

[functions.stripe-webhook]
enabled = true
verify_jwt = true  # Nu are CORS, nu necesită --no-verify-jwt
entrypoint = "./functions/stripe-webhook/index.ts"
```

## Variabile de Mediu

Setează secrets în Supabase:

```bash
supabase secrets set \
  ANON_KEY="eyJ..." \
  SERVICE_ROLE_KEY="eyJ..." \
  PROJECT_URL="https://xxx.supabase.co" \
  JWT_SECRET="your-jwt-secret" \
  STRIPE_SECRET_KEY="sk_..." \
  STRIPE_PRICE_ID="price_..." \
  STRIPE_WEBHOOK_SECRET="whsec_..."
```

## Frontend - Trimitere JWT

```typescript
// auth.service.ts
const session = this.auth.session();
const accessToken = session?.access_token;

if (!accessToken) {
  throw new Error('Sesiune expirată');
}

const { data, error } = await this.supabase.functions.invoke('start-trial', {
  headers: {
    Authorization: `Bearer ${accessToken}`,  // ✅ OBLIGATORIU
  },
  body: { days: 10 },
});
```

## Troubleshooting

### Eroare 503 la OPTIONS

**Cauză:** Platformă Supabase blochează OPTIONS când `verify_jwt=true`

**Soluție:** Deploy cu `--no-verify-jwt`
```bash
supabase functions deploy start-trial --no-verify-jwt
```

### Eroare 401 la POST

**Cauză:** JWT nu e trimis sau e invalid

**Soluție:** Verifică că trimiți `Authorization: Bearer ${accessToken}` în header

### Eroare "User mismatch"

**Cauză:** User ID din JWT nu corespunde cu cel din request body

**Soluție:** Verifică că trimiți `supabaseUid: user.id` corect

## Best Practices

1. ✅ Deploy cu `--no-verify-jwt` pentru funcții cu CORS
2. ✅ Verifică JWT manual în cod (supabase.auth.getUser())
3. ✅ Validează user ID din JWT vs request
4. ✅ Returnează CORS headers în toate răspunsurile (inclusiv erori)
5. ✅ Trimite `Authorization: Bearer ${token}` din frontend
6. ✅ Nu stoca SERVICE_ROLE_KEY în frontend
