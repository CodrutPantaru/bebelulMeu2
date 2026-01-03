# Production Deployment Checklist

## ✅ Pre-Deploy Verificări

### 1. Environment Configuration
- [x] Environment files create (production & development)
- [x] Supabase keys configured
- [ ] Stripe Production Price ID setat în `environment.ts`
- [ ] Verificat că nu există keys hardcodate în cod

### 2. Build & Performance
- [x] Build configuration optimizată (optimization: true, sourceMap: false)
- [x] Budget limits rezonabile (2MB initial, 5MB max)
- [x] Service Worker enabled pentru production
- [ ] Test build production: `npm run build`
- [ ] Verificat dimensiunea bundle-urilor

### 3. Error Handling & Monitoring
- [x] Global Error Handler configurat
- [x] Toast Service pentru user feedback
- [x] Loading Service pentru UI states
- [x] Analytics Service pregătit (TODO: integrate service)
- [ ] Error tracking service integrat (ex: Sentry)

### 4. Security
- [x] Security headers în web.config
- [x] Content Security Policy (CSP) configurat
- [x] X-Frame-Options, X-Content-Type-Options
- [x] CORS configurat corect în Edge Functions
- [x] JWT verificat manual în Edge Functions

### 5. Edge Functions
- [x] Deploy cu `--no-verify-jwt` pentru CORS
- [x] JWT verificat manual în cod
- [x] Environment variables setate în Supabase:
  - [ ] ANON_KEY
  - [ ] SERVICE_ROLE_KEY
  - [ ] PROJECT_URL
  - [ ] JWT_SECRET
  - [ ] STRIPE_SECRET_KEY
  - [ ] STRIPE_PRICE_ID
  - [ ] STRIPE_WEBHOOK_SECRET

### 6. PWA & Service Worker
- [x] Service Worker enabled
- [x] manifest.webmanifest configurat
- [ ] Icons pentru toate dimensiunile
- [ ] Test offline functionality

### 7. Testing
- [ ] Test manual toate feature-urile principale
- [ ] Test authentication flow
- [ ] Test payment flow (Stripe checkout)
- [ ] Test trial activation
- [ ] Test pe mobile devices
- [ ] Test în multiple browsers

### 8. Stripe Configuration
- [ ] Webhook configurat în Stripe Dashboard
- [ ] Webhook secret setat în Supabase Edge Functions
- [ ] Test payments în Stripe Test Mode
- [ ] Switch to Production Mode în Stripe
- [ ] Update price IDs pentru production

## 🚀 Deploy Steps

### 1. Build Application
```bash
npm run build
```

### 2. Deploy Edge Functions
```bash
npm run deploy:functions
# sau
supabase functions deploy start-trial create-checkout create-portal-session --no-verify-jwt
supabase functions deploy stripe-webhook expire-trials
```

### 3. Set Supabase Secrets
```bash
supabase secrets set \
  ANON_KEY="..." \
  SERVICE_ROLE_KEY="..." \
  PROJECT_URL="..." \
  JWT_SECRET="..." \
  STRIPE_SECRET_KEY="..." \
  STRIPE_PRICE_ID="..." \
  STRIPE_WEBHOOK_SECRET="..."
```

### 4. Deploy Frontend
- Upload `dist/bebelul-meu/browser/*` to hosting (Azure, Vercel, etc.)
- Configurează routing pentru SPA (redirect la index.html)
- Verifică că web.config este inclus (pentru IIS/Azure)

### 5. Configure Stripe Webhook
1. Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://xxx.supabase.co/functions/v1/stripe-webhook`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copy webhook secret și update în Supabase

### 6. Post-Deploy Verification
- [ ] Test login/signup
- [ ] Test trial activation
- [ ] Test Stripe payment (test mode first)
- [ ] Verifică Edge Functions logs
- [ ] Verifică error tracking
- [ ] Test PWA installation
- [ ] Verifică performance (Lighthouse)

## 📊 Monitoring & Maintenance

### Analytics (TODO: Integrate)
- Google Analytics / Plausible
- Track user actions
- Track errors
- Track conversion funnel

### Error Tracking (TODO: Integrate)
- Sentry / LogRocket
- Track JavaScript errors
- Track API errors
- User session replay

### Performance Monitoring
- Lighthouse scores
- Core Web Vitals
- Bundle size monitoring

## 🔧 Optimization Ideas

### Performance
- [ ] Lazy load routes
- [ ] Image optimization
- [ ] Font optimization
- [ ] Implement virtual scrolling for large lists

### User Experience
- [ ] Add loading skeletons
- [ ] Implement optimistic UI updates
- [ ] Add animations/transitions
- [ ] Improve mobile UX

### Features
- [ ] Email notifications
- [ ] Push notifications (PWA)
- [ ] Export data functionality
- [ ] Dark mode

## 📝 Production Commands

```bash
# Build for production
npm run build

# Deploy edge functions
npm run deploy:functions

# Analyze bundle size
npm run build:analyze

# Test locally
npm start
```

## 🌐 Domain & Hosting Setup

### Azure Static Web Apps / App Service
1. Connect GitHub repository
2. Configure build settings:
   - Build command: `npm run build`
   - Output location: `dist/bebelul-meu/browser`
3. Add environment variables
4. Configure custom domain
5. Setup SSL certificate

### Vercel / Netlify
1. Import project from GitHub
2. Framework preset: Angular
3. Build command: `npm run build`
4. Output directory: `dist/bebelul-meu/browser`
5. Add environment variables
6. Deploy

## 🔐 Security Best Practices

- ✅ Nu commit-a keys în repository
- ✅ Folosește environment variables
- ✅ Enable HTTPS everywhere
- ✅ Set security headers
- ✅ Implement rate limiting (la nivel de Edge Functions)
- ✅ Validate input pe backend
- ✅ Sanitize user input
- ✅ Regular security audits

## 📞 Support & Maintenance

- Monitor error logs daily
- Review analytics weekly
- Update dependencies monthly
- Backup database regularly
- Test payment flow monthly
- Review security settings quarterly
