# Configurație Multi-Platformă

## Descriere

Aplicația suportă două modele de business pe domenii diferite:

### 1. **bebelulmeu.ro** - Model Premium (Subscription)
- ✅ **Autentificare**: Login, Register, Logout
- ✅ **Subscripții**: Free Trial, PRO, Upgrade
- ✅ **Stripe Payments**: Planuri Monthly, Quarterly, Annual, Lifetime
- ✅ **Badge-uri**: FREE, TRIAL, PRO
- ❌ **Reclame**: Nu există reclame

### 2. **miobebe.com** - Model Ad-Supported (Freemium)
- ❌ **Autentificare**: Fără login/register (acces direct)
- ❌ **Subscripții**: Fără upgrade sau planuri
- ❌ **Badge-uri**: Fără badge-uri de status
- ✅ **Reclame**: Afișare reclame Google AdSense / alte rețele
- ✅ **Toate funcționalitățile**: Gratuite, suportate prin reclame

## Implementare Tehnică

### PlatformConfigService

Serviciul care detectează automat hostname-ul și configurează platforma:

```typescript
// src/app/services/platform-config.service.ts

@Injectable({ providedIn: 'root' })
export class PlatformConfigService {
  
  // Detectare automată hostname
  get isPremiumPlatform(): boolean {
    return hostname.includes('bebelulmeu.ro') || hostname === 'localhost';
  }

  get isAdSupportedPlatform(): boolean {
    return hostname.includes('miobebe.com');
  }

  // Feature flags
  get hasAuthFeatures(): boolean {
    return this.isPremiumPlatform;
  }

  get hasUpgradeFeatures(): boolean {
    return this.isPremiumPlatform;
  }

  get hasAds(): boolean {
    return this.isAdSupportedPlatform;
  }
}
```

### Componente Actualizate

#### Header Component
```html
<!-- Profile menu - ascuns pe miobebe.com -->
@if (platformConfig.hasAuthFeatures) {
  <div class="profile-menu">
    <!-- Login/Logout/Profile -->
  </div>
}

<!-- Upgrade CTA - ascuns pe miobebe.com -->
<ng-container *ngIf="platformConfig.hasUpgradeFeatures && !auth.isPro()">
  <a routerLink="/upgrade">Upgrade to PRO</a>
</ng-container>

<!-- Badge PRO/TRIAL/FREE - ascuns pe miobebe.com -->
<div *ngIf="platformConfig.hasUpgradeFeatures">
  <span>{{ auth.isPro() ? 'PRO' : 'FREE' }}</span>
</div>
```

#### Landing Component
```html
<!-- Premium Upsell - doar pe bebelulmeu.ro -->
<section *ngIf="platformConfig.hasUpgradeFeatures && !auth.hasProAccess()">
  <button (click)="router.navigate(['/upgrade'])">
    Unlock Premium Features
  </button>
</section>

<!-- Reclame - doar pe miobebe.com -->
<app-ad-placeholder 
  *ngIf="platformConfig.hasAds"
  label="Sponsored"
  width="320"
  height="100">
</app-ad-placeholder>
```

## Deployment Configuration

### bebelulmeu.ro
```bash
# Cloudflare Pages / Vercel
DOMAIN=bebelulmeu.ro
STRIPE_ENABLED=true
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
STRIPE_PRICE_ID_MONTHLY=price_xxx
STRIPE_PRICE_ID_ANNUAL=price_xxx
```

### miobebe.com
```bash
# Cloudflare Pages / Vercel
DOMAIN=miobebe.com
STRIPE_ENABLED=false
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
GOOGLE_ADSENSE_ID=ca-pub-xxx  # Pentru reclame
```

## Testing Local

### Test bebelulmeu.ro (Premium)
```bash
# localhost = premium platform by default
npm start
# Open: http://localhost:4200
# ✅ Login/Register visible
# ✅ Upgrade buttons visible
# ❌ No ads
```

### Test miobebe.com (Ad-Supported)
```bash
# Modifică temporary în platform-config.service.ts:
get isPremiumPlatform(): boolean {
  return false; // Force ad-supported mode
}

npm start
# ❌ Login/Register hidden
# ❌ Upgrade buttons hidden
# ✅ Ads visible
```

## Componente Afectate

### ✅ Actualizate pentru Multi-Platform
- [x] `header.component.ts/html` - Profile menu, login/logout, upgrade CTA
- [x] `landing.component.ts/html` - Premium upsell, ad placements
- [x] `platform-config.service.ts` - Platform detection
- [x] `ad-placeholder.component.ts` - Ad container

### 🔄 De Actualizat (Dacă este nevoie)
- [ ] `settings.component` - Poate ascunde "Delete Account" pe miobebe.com
- [ ] `upgrade.component` - Redirecționare automată pe miobebe.com
- [ ] `auth/*.components` - Redirecționare automată pe miobebe.com
- [ ] `route-guards` - Permite acces fără autentificare pe miobebe.com

## Migrare Utilizatori

### Scenarii

1. **Utilizator bebelulmeu.ro cu cont PRO**
   - Acces: bebelulmeu.ro ✅
   - Acces: miobebe.com ✅ (toate funcțiile, fără login)
   - Status: Păstrează PRO pe bebelulmeu.ro

2. **Utilizator miobebe.com (fără cont)**
   - Acces: miobebe.com ✅ (direct, cu reclame)
   - Acces: bebelulmeu.ro ✅ (poate crea cont pentru PRO)

3. **Date locale**
   - Date salvate în localStorage
   - Funcționează pe ambele domenii
   - Google Drive sync disponibil pe ambele

## SEO & Marketing

### bebelulmeu.ro
- Meta: "Premium baby tracking with PRO features"
- Focus: Subscription, advanced features, no ads
- Target: Parents willing to pay for premium experience

### miobebe.com
- Meta: "Free baby tracking app with ads"
- Focus: Free access, ad-supported, all features
- Target: Price-sensitive parents, international market

## Monitorizare

### Metrici bebelulmeu.ro
- Conversie Free → Trial → PRO
- Retenție subscripții
- Churn rate

### Metrici miobebe.com
- DAU (Daily Active Users)
- Ad impressions & revenue
- Engagement rate

## Notes Importante

⚠️ **Platform Detection**
- Se bazează pe `window.location.hostname`
- `localhost` = premium platform (development)
- Production: hostname-ul real determină platforma

⚠️ **Data Storage**
- Date locale (localStorage) - funcționează pe ambele
- Google Drive - funcționează pe ambele
- Supabase auth - doar pe bebelulmeu.ro

⚠️ **Route Guards**
- Pe bebelulmeu.ro: cerințe de autentificare pentru anumite rute
- Pe miobebe.com: toate rutele sunt publice

## Întrebări Frecvente

**Q: Pot să am cont pe ambele domenii?**
A: Da, dar autentificarea există doar pe bebelulmeu.ro. Pe miobebe.com nu ai nevoie de cont.

**Q: Datele mele sunt sincronizate între domenii?**
A: Datele locale (browser) sunt separate. Folosește Google Drive pentru sincronizare între dispozitive/domenii.

**Q: Dacă am PRO pe bebelulmeu.ro, am acces fără reclame pe miobebe.com?**
A: Nu, domeniile sunt separate. PRO pe bebelulmeu.ro = fără reclame acolo. Pe miobebe.com toată lumea vede reclame.

**Q: Pot să upgrade de pe miobebe.com?**
A: Nu, upgrade-ul este disponibil doar pe bebelulmeu.ro. Miobebe.com este 100% gratuit cu reclame.
