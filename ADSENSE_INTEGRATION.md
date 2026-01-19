# Google AdSense Integration Guide

## 🎯 Overview

Aplicația suportă două modele de business:
- **bebelulmeu.ro**: Premium cu subscripții Stripe
- **miobebe.com**: Gratuit cu reclame Google AdSense

## 📋 Setup Instructions

### 1. Obține AdSense Account

1. Accesează [Google AdSense](https://www.google.com/adsense/)
2. Creează un cont și adaugă domeniul **miobebe.com**
3. Așteaptă aprobarea de la Google (poate dura câteva zile)

### 2. Configurare în Aplicație

În `main.ts` sau în `app.config.ts`, inițializează AdSense:

```typescript
import { AdSenseService } from './app/services/adsense.service';

// In your bootstrap or APP_INITIALIZER
const adSenseService = inject(AdSenseService);
adSenseService.setAdClient('ca-pub-XXXXXXXXXXXXXXXX'); // Your AdSense Publisher ID
```

### 3. Obține Ad Slot IDs

1. În AdSense Dashboard → **Ads** → **By ad unit**
2. Creează ad units pentru diferite dimensiuni:
   - **Header Banner**: 728x90 (Leaderboard)
   - **Sidebar**: 300x250 (Medium Rectangle)
   - **Mobile Banner**: 320x50 (Mobile Banner)
   - **In-content**: 336x280 (Large Rectangle)
   - **Responsive**: Auto (se adaptează)

3. Copiază **data-ad-slot** pentru fiecare unitate

## 🎨 Usage Examples

### Exemplu 1: Banner Responsiv (Auto)

```html
<app-adsense 
  *ngIf="platformConfig.hasAds"
  adSlot="1234567890"
  adFormat="auto"
  display="block"
  [fullWidthResponsive]="true"
  [isDark]="isDarkMode">
</app-adsense>
```

### Exemplu 2: Rectangle Fix (300x250)

```html
<app-adsense 
  *ngIf="platformConfig.hasAds"
  adSlot="0987654321"
  adFormat="rectangle"
  display="inline-block"
  [isDark]="isDarkMode"
  label="Sponsored">
</app-adsense>
```

### Exemplu 3: Banner în Header (728x90)

```html
<div class="container mx-auto">
  <app-adsense 
    *ngIf="platformConfig.hasAds"
    adSlot="1122334455"
    adFormat="horizontal"
    display="block"
    [isDark]="isDarkMode">
  </app-adsense>
</div>
```

## 📍 Locații Recomandate pentru Reclame

### 1. Landing Page (landing.html)

```html
<!-- Top Banner -->
<div class="container mx-auto px-4 pt-4">
  <app-adsense *ngIf="platformConfig.hasAds" adSlot="SLOT_1" adFormat="auto"></app-adsense>
</div>

<!-- Content -->
<div class="quick-actions">...</div>

<!-- Mid-content Ad -->
<app-adsense *ngIf="platformConfig.hasAds" adSlot="SLOT_2" adFormat="rectangle"></app-adsense>

<!-- Tools Section -->
<div class="tools-grid">...</div>

<!-- Bottom Banner -->
<app-adsense *ngIf="platformConfig.hasAds" adSlot="SLOT_3" adFormat="auto"></app-adsense>
```

### 2. Header (header.html)

```html
<!-- In dropdown menu, before test data section -->
<div [ngClass]="isDarkMode ? 'bg-slate-700/50' : 'bg-slate-100'" class="h-px my-1.5"></div>

<app-adsense 
  *ngIf="platformConfig.hasAds"
  adSlot="MENU_AD_SLOT"
  adFormat="rectangle"
  display="block"
  [isDark]="isDarkMode"
  [showPlaceholder]="false">
</app-adsense>

<div [ngClass]="isDarkMode ? 'bg-slate-700/50' : 'bg-slate-100'" class="h-px my-1.5"></div>
```

### 3. Timeline Page

```html
<!-- Between sections -->
<div class="timeline-content">
  <!-- Timeline items -->
</div>

<app-adsense 
  *ngIf="platformConfig.hasAds" 
  adSlot="TIMELINE_SLOT"
  adFormat="auto">
</app-adsense>
```

### 4. Measurements Page

```html
<!-- After chart, before history -->
<app-adsense 
  *ngIf="platformConfig.hasAds" 
  adSlot="MEASUREMENTS_SLOT"
  adFormat="horizontal">
</app-adsense>
```

## 🎯 Ad Formats

| Format | Dimensiune | Folosire |
|--------|-----------|----------|
| `auto` | Responsive | Recomandat - se adaptează |
| `rectangle` | 300x250 | Sidebar, în conținut |
| `horizontal` | 728x90 | Header, footer |
| `vertical` | 160x600 | Sidebar fix |

## ⚙️ AdSense Service API

```typescript
// Set client ID (call once at app startup)
adSenseService.setAdClient('ca-pub-XXXXXXXXXXXXXXXX');

// Get client ID
const clientId = adSenseService.getAdClient();

// Load script manually (automatic in component)
await adSenseService.loadAdSenseScript();

// Push ad manually (automatic in component)
adSenseService.pushAd();
```

## 🔧 Troubleshooting

### Reclamele nu se afișează?

1. **Verifică Console**: Uită-te după erori AdSense
2. **AdBlocker**: Dezactivează extensiile de blocare reclame
3. **Client ID**: Verifică că `setAdClient()` este apelat cu ID-ul corect
4. **Slot ID**: Verifică că `adSlot` este corect pentru fiecare unitate
5. **Domeniu**: Asigură-te că domeniul este aprobat în AdSense
6. **Timp**: Noile site-uri pot dura câteva ore până când reclamele încep să apară

### Placeholder-ul rămâne vizibil?

- AdSense poate dura câteva secunde să încarce
- Dacă nu există reclame disponibile, placeholder-ul rămâne
- Setează `[showPlaceholder]="false"` pentru a-l ascunde

### Testing Local

AdSense nu va funcționa pe localhost. Pentru testare:
- Folosește un domeniu de test aprobat în AdSense
- Sau testează direct pe **miobebe.com** după deployment

## 📊 Best Practices

### ✅ DO:
- Plasează max 3-4 reclame per pagină (politica Google)
- Folosește `adFormat="auto"` pentru responsive
- Testează pe device-uri mobile
- Monitorizează performance în AdSense Dashboard
- Respectă Google AdSense Program Policies

### ❌ DON'T:
- Nu plasa prea multe reclame (spam)
- Nu încuraja click-uri ("Click aici!")
- Nu plasa reclame în popup-uri sau overlay-uri
- Nu modifica stilurile AdSense
- Nu ascunde conținutul în spatele reclamelor

## 🚀 Next Steps

1. ✅ Creează AdSense account
2. ✅ Adaugă **miobebe.com** și așteaptă aprobare
3. ✅ Configurează ad units în AdSense Dashboard
4. ✅ Copiază Publisher ID (`ca-pub-XXXXXXXXXXXXXXXX`)
5. ✅ Copiază Slot IDs pentru fiecare ad unit
6. ✅ Actualizează `main.ts` cu `setAdClient()`
7. ✅ Înlocuiește `<app-ad-placeholder>` cu `<app-adsense>`
8. ✅ Testează pe **miobebe.com** (nu pe localhost)
9. ✅ Monitorizează earnings în AdSense Dashboard

## 📖 Resources

- [Google AdSense Help](https://support.google.com/adsense)
- [AdSense Program Policies](https://support.google.com/adsense/answer/48182)
- [Ad Formats Guide](https://support.google.com/adsense/answer/9183460)
- [Optimization Tips](https://support.google.com/adsense/answer/9364)
