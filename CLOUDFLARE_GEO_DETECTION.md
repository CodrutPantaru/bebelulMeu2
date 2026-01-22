# Cloudflare Country Detection for SEO

## Overview

Implementare a detecției țării din cookie-ul Cloudflare, utilizată pentru optimizarea SEO pe platformele cu anunțuri (`adSupported`).

## Context

Cloudflare trimite automat un cookie `cf-ipcountry` care conține codul țării (ex: `RO`, `US`, `GB`) din care este accesat site-ul. Această informație este esențială pentru:
- Optimizarea SEO pe bază de țară
- Geo-targeting a anunțurilor
- Personalizarea conținutului pentru diferite regiuni
- Conformare cu normele locale

**Detecția se efectuează DOAR pentru platformele ad-supported (Mio Bebe).**

## Arhitectură

### 1. **CloudflareCountryService** (`src/app/services/cloudflare-country.service.ts`)

Serviciu care se ocupă cu detecția și gestionarea informațiilor de țară.

#### Metode principale:
- `countryCode()` - Returneaza codul țării detectat (signal)
- `isSupportedCountryForAds(countryCode)` - Verifică dacă țara este suportată pentru anunțuri
- `getGeoInfo()` - Returneaza informații complete de geo-targeting
- `refreshDetection()` - Reîncarcă detecția țării

#### Surse de detecție (în ordinea priorității):
1. **Cookie `cf-ipcountry`** - Setat automat de Cloudflare
2. **Meta tag `cf-ipcountry`** - Alternativă dacă Cloudflare nu setează cookie
3. Null - Dacă detecția eșuează

```typescript
const countryCode = this.cloudflareCountry.countryCode(); // Signal
const geoInfo = this.cloudflareCountry.getGeoInfo(); 
// { country: "RO", supported: true }
```

### 2. **PlatformConfigService** (Actualizat)

Integrează CloudflareCountryService pentru inițializare.

```typescript
// În constructor, dacă platformă este ad-supported:
if (this.adSupported) {
  this.initializeCountryDetection(); // Logare info geo
}
```

### 3. **SeoService** (Actualizat)

Adaugă metode pentru SEO pe bază de țară.

#### Metode noi:
- `getCountryForSeo()` - Returnează informații de țară pentru SEO
- `isCountrySupportedForAds()` - Verifică suport anunțuri pentru țara curentă
- `setHrefLangTags(url, countries)` - Setează hreflang tags
- `logGeoTargetingAnalytics(pageUrl, pageTitle)` - Logare analytics geo

```typescript
// Exemplu de utilizare în componente
const geoInfo = this.seoService.getCountryForSeo();
console.log(geoInfo); // { country: "RO", supported: true }

// Logare analytics
this.seoService.logGeoTargetingAnalytics('/home', 'Home Page');
```

## Configurare Cloudflare

### Cerințe:
- Plan Cloudflare **Enterprise** sau superior (pentru cookie `cf-ipcountry`)
- Alternativ: Server-side page rule care setează header `CF-IPCountry`

### Pași de configurare:

1. **Verificare cookie în Cloudflare Dashboard:**
   - Settings → Security → Attack Protection
   - Verificati că "Browser Integrity Check" este activat
   - Cookie `cf-ipcountry` este setat automat de Cloudflare

2. **Testare cookie:**
   - Deschideți DevTools → Application → Cookies
   - Cautati cookie `cf-ipcountry`
   - Valoarea ar trebui să fie codul țării (ex: `RO`, `US`)

3. **Page Rules (dacă este necesar):**
   - Rules → Page Rules
   - Creati regula pentru capturarea și transmiterea header-ului
   ```
   URL: *.miobebe.com/*
   Cache Level: Cache Everything
   Edge Cache TTL: 1 day
   ```

### Verificare în navigator:

```javascript
// În console
document.cookie
// Ar trebui să vedeți: ... cf-ipcountry=RO; ...

// Sau prin serviciu
inject(CloudflareCountryService).getGeoInfo()
// { country: "RO", supported: true }
```

## Liste de țări suportate

**Țări cu suport pentru anunțuri:**
- UE: RO, BG, HR, HU, LT, LV, EE, CZ, SK, PL, AT, BE, CH, DE, DK, ES, FI, FR, GB, GR, IE, IT, NL, NO, PT, SE, TR
- Alte: US, CA, AU, NZ, BR, MX, AR, IN, SG, HK, JP, KR

### Actualizare listă:

Editați `CloudflareCountryService.isSupportedCountryForAds()`:

```typescript
public isSupportedCountryForAds(countryCode: string): boolean {
  const supportedCountries = [
    'US', 'GB', // ... adaugati țări
  ];
  return supportedCountries.includes(countryCode.toUpperCase());
}
```

## Flux de implementare

```
User Access
    ↓
Cloudflare setează cookie cf-ipcountry
    ↓
App Load (index.ads.html)
    ↓
PlatformConfigService constructor
    ↓
Inițializare CloudflareCountryService
    ↓
Detecție țară din cookie
    ↓
SeoService logare analytics geo
    ↓
Optimizare SEO și geo-targeting
```

## Exemple de utilizare

### În componente

```typescript
import { CloudflareCountryService } from '../../services/cloudflare-country.service';
import { SeoService } from '../../services/seo.service';

export class MyComponent implements OnInit {
  private cloudflareCountry = inject(CloudflareCountryService);
  private seoService = inject(SeoService);

  ngOnInit() {
    // Obține informații geo
    const geoInfo = this.cloudflareCountry.getGeoInfo();
    console.log('Country:', geoInfo.country);
    console.log('Ads supported:', geoInfo.supported);

    // Logare analytics
    this.seoService.logGeoTargetingAnalytics(
      '/home',
      'Home Page'
    );

    // Setare hreflang tags
    this.seoService.setHrefLangTags('https://miobebe.com/home');
  }
}
```

### În template

```html
<ng-container *ngIf="(cloudflareCountry.countryCode() as country) && country !== null">
  <p>Vizitator din: {{ country }}</p>
</ng-container>
```

## Debugging

### 1. Verificare cookie în browser:
```javascript
// DevTools Console
document.cookie.split(';').find(c => c.includes('cf-ipcountry'))
// Output: "cf-ipcountry=RO"
```

### 2. Verificare serviciu:
```javascript
// DevTools Console
ng.probe(document.querySelector('app-root')).injector.get(CloudflareCountryService).getGeoInfo()
// Output: { country: "RO", supported: true }
```

### 3. Loguri din console:
```
[Cloudflare] Country detected from cookie: RO
[PlatformConfig] Geo-targeting info: { country: "RO", supported: true }
[SEO] Geo-targeting analytics: { page: "/home", country: "RO", ... }
```

### 4. Testare simulare alt-țară:

În console, simulati alt-țară:
```javascript
// Suprascriu cookie (temporar, doar pentru test)
document.cookie = "cf-ipcountry=US; path=/";

// Reîncarcati detecția
ng.probe(document.querySelector('app-root'))
  .injector.get(CloudflareCountryService)
  .refreshDetection();
```

## Limitări

1. **Cookie-ul nu este disponibil imediat:** Se setează de către Cloudflare, nu de Angular
2. **Necesită plan Cloudflare paid:** Cookie nu este disponibil pe planurile free
3. **Privacy:** Informația de țară nu trebuie stocată pe client permanent
4. **Timing:** Detecția se face la inițializare app, nu pe fiecare pagină

## Performance

- **Inițializare:** ~1ms (citire cookie)
- **Detecție:** Sincronă, fără I/O
- **Memory:** Minimal (~1KB per sesiune)

## Securitate

- Nu se stochează informații personale
- Cookie-ul `cf-ipcountry` este read-only din perspectiva aplicației
- Nu se trimite informație de țară către servere externe (doar logging local)

## TODOs viitori

- [ ] Integrare cu analytics service (Google Analytics, Matomo)
- [ ] Personalizare anunțuri pe bază de țară
- [ ] A/B testing pe bază de geo-targeting
- [ ] CDN optimization per țară
- [ ] Content delivery optimization

## Linkuri utile

- [Cloudflare CF-IPCountry Header Docs](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- [SEO Geo-targeting Guide](https://developers.google.com/search/docs/specialty/international)
- [hreflang Spec](https://www.w3.org/TR/html-rdfa/)
