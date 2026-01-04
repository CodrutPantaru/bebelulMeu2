# Bebelul Meu - SEO Optimization Guide

## Overview

This document describes the SEO (Search Engine Optimization) implementation for Bebelul Meu application. The implementation includes:

- Meta tags management
- Sitemap & Robots.txt
- Structured data (JSON-LD)
- Dynamic page titles and descriptions
- Social media optimization (Open Graph, Twitter Cards)

---

## SEO Service

The `SeoService` manages all SEO-related meta tags and structured data.

### Location
`src/app/services/seo.service.ts`

### Key Features

1. **Default Meta Tags** - Initialized on app bootstrap
2. **Page-Specific Meta Tags** - Updated on route changes
3. **Open Graph Tags** - For social media sharing
4. **Twitter Cards** - For Twitter integration
5. **Structured Data** - JSON-LD for rich snippets

### Usage

```typescript
import { SeoService } from './services/seo.service';

constructor(private seo: SeoService) {}

ngOnInit() {
  // Set home page SEO
  this.seo.setHomePage();
  
  // Or set specific page
  this.seo.setMeasurementsPage();
}
```

---

## Meta Tags by Page

### Home Page (/)
- **Title**: Bebelul Meu - Asistent Complet Vaccinări, Măsurări & Dezvoltare
- **Description**: Aplicație PWA gratuită pentru urmărirea vaccinării, măsurărilor și dezvoltării copilului. Sincronizare automată cu Google Drive. Disponibil pe telefon și desktop.
- **Keywords**: vaccin, copil, bebeluș, calendar vaccinare, măsurări, dezvoltare, PWA, România

### Vaccinations Page (/timeline)
- **Title**: Programul de Vaccinare - Bebelul Meu
- **Description**: Gestionează ușor programul de vaccinare al copilului tău. Calendar complet, notificări, istoric și sincronizare cu Google Drive.
- **Keywords**: calendar vaccinare, vaccin copil, programul de imunizare, notificări vaccin

### Measurements Page (/measurements)
- **Title**: Urmărire Măsurări Copil - Grafice WHO - Bebelul Meu
- **Description**: Urmărește înălțimea, greutatea și perimetrul cranial cu grafice WHO. Compară măsurătorile cu standardele internaționale. Sincronizare automată.
- **Keywords**: măsurări copil, înălțime copil, greutate copil, grafice WHO, percentile

### Diapers Page (/diapers)
- **Title**: Urmărire Scutece - Statistici & Grafice - Bebelul Meu
- **Description**: Ține evidența zilei schimbărilor de scutece. Statistici complete și grafice pentru a înțelege rutina copilului.
- **Keywords**: scutece copil, tracker scutece, statistici scutece

### Feeding Page (/feeding)
- **Title**: Urmărire Hrănire - Alăptare & Mâncare - Bebelul Meu
- **Description**: Urmărește alăptarea și alimentația copilului. Ține evidența durată, tip și notițe. Sincronizare automată.
- **Keywords**: alăptare, hrănire copil, mâncare bebeluș, statistici mâncare

### Sleep Page (/sleeping)
- **Title**: Urmărire Somn Copil - Grafice & Statistici - Bebelul Meu
- **Description**: Ține evidența somnului copilului tău. Grafice de somn, pattern analiza și sfaturi pentru un somn sănătos.
- **Keywords**: somn copil, tracker somn, ore somn bebeluș, pattern somn

### Development Page (/development)
- **Title**: Etape Dezvoltare Copil - Urmărire Progres - Bebelul Meu
- **Description**: Urmărește etapele importante de dezvoltare a copilului. Teething, rolling, crawling și alte milestone-uri.
- **Keywords**: dezvoltare copil, milestone copil, teething, etape dezvoltare

### Medicine Page (/meds)
- **Title**: Urmărire Medicamente - Medicamente & Tratamente - Bebelul Meu
- **Description**: Gestionează medicamentele și tratamentele copilului. Ține evidența dozajului și frecvenței.
- **Keywords**: medicamente copil, tratament, dozaj, istoric medicamente

### Settings Page (/settings)
- **Title**: Setări - Bebelul Meu
- **Description**: Configurează setările aplicației. Sincronizare Google Drive, teme, limbi și alte opțiuni.
- **Keywords**: setări, sincronizare, Google Drive

### Privacy Page (/privacy)
- **Title**: Politica de Confidențialitate - Bebelul Meu
- **Description**: Citește politica noastră de confidențialitate. Cum protejăm datele tale și ale copilului.
- **Keywords**: confidențialitate, date personale, GDPR

### Terms Page (/terms)
- **Title**: Termeni & Condiții - Bebelul Meu
- **Description**: Citește termenii și condițiile de utilizare a aplicației Bebelul Meu.
- **Keywords**: termeni, condiții, utilizare

---

## Sitemap

**File**: `public/sitemap.xml`

The sitemap includes:
- All main routes with proper priority
- Image URLs for social media
- Lastmod dates for indexing
- Change frequency for crawl optimization

Features:
- Priority 1.0 for homepage
- Priority 0.9 for main features (vaccinations, measurements)
- Priority 0.8 for supporting features
- Priority 0.7 for legal pages
- Priority 0.5 for auth pages

---

## Robots.txt

**File**: `public/robots.txt`

Configuration:
- Allows all crawlers by default
- Blocks specific bad bots (MJ12bot, AhrefsBot)
- Specifies crawl delay (5 seconds)
- Links to sitemap.xml
- Canonical host specification

---

## Open Graph & Social Meta Tags

All pages include:
- **og:type** - website
- **og:url** - page URL
- **og:title** - page title
- **og:description** - page description
- **og:image** - app icon (512x512)
- **og:site_name** - Bebelul Meu
- **og:locale** - ro_RO

Twitter Cards:
- **twitter:card** - summary_large_image
- **twitter:site** - @BebelulMeu
- **twitter:title** - page title
- **twitter:description** - page description
- **twitter:image** - app icon

---

## Structured Data (JSON-LD)

### Organization Schema
```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Bebelul Meu",
  "url": "https://bebelulmeu.ro",
  "logo": "https://bebelulmeu.ro/assets/icons/appIcon-512.png",
  "sameAs": [
    "https://www.facebook.com/BebelulMeu",
    "https://www.instagram.com/BebelulMeu",
    "https://twitter.com/BebelulMeu"
  ]
}
```

### SoftwareApplication Schema
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Bebelul Meu",
  "applicationCategory": "HealthApplication",
  "operatingSystem": "Web, Android, iOS",
  "offers": {
    "price": "0"
  }
}
```

---

## Implementation in Components

### Auto-Update on Route Change

The `AppComponent` automatically updates SEO meta tags when the route changes:

```typescript
this.routerSub = this.router.events
  .pipe(filter(event => event instanceof NavigationEnd))
  .subscribe((event: any) => {
    this.updateSeoForRoute(event.urlAfterRedirects);
  });

private updateSeoForRoute(url: string): void {
  switch (url) {
    case '/measurements':
      this.seo.setMeasurementsPage();
      break;
    // ... other routes
  }
}
```

### Manual Update

For component-specific customization:

```typescript
import { SeoService } from '../../services/seo.service';

export class MyComponent implements OnInit {
  constructor(private seo: SeoService) {}

  ngOnInit() {
    this.seo.updateMetaTags({
      title: 'Custom Page Title',
      description: 'Custom page description',
      keywords: 'custom, keywords',
      image: '/custom-image.png',
      url: 'https://bebelulmeu.ro/custom'
    });
  }
}
```

---

## Configuration Checklist

- [ ] Replace `G-XXXXXXXXXX` in index.html with actual Google Analytics ID
- [ ] Update `google-site-verification` meta tag with Google Search Console verification code
- [ ] Update social media URLs in SeoService (Facebook, Instagram, Twitter)
- [ ] Update contact email in SeoService
- [ ] Update base URL if different from `https://bebelulmeu.ro`
- [ ] Verify sitemap.xml is accessible at `/sitemap.xml`
- [ ] Verify robots.txt is accessible at `/robots.txt`
- [ ] Submit sitemap to Google Search Console
- [ ] Submit sitemap to Bing Webmaster Tools

---

## SEO Best Practices

### 1. Page Load Performance
- Application is PWA - scores well on Core Web Vitals
- Service Worker for offline functionality
- Lazy loading of components

### 2. Mobile Optimization
- Responsive design with Tailwind CSS
- Mobile-first approach
- Viewport meta tags configured

### 3. Content Optimization
- Descriptive titles and descriptions (meta tags)
- Proper heading hierarchy
- Semantic HTML

### 4. Technical SEO
- Canonical URLs implemented
- Proper HTTP headers (set in server config)
- XML sitemap provided
- Robots.txt configured
- Structured data markup (JSON-LD)

### 5. Social Integration
- Open Graph tags for Facebook/LinkedIn
- Twitter Card tags
- Proper image metadata

---

## Monitoring & Analytics

### Google Search Console
1. Add property: https://bebelulmeu.ro
2. Verify with meta tag or DNS
3. Submit sitemap
4. Monitor:
   - Coverage (indexing status)
   - Performance (clicks, impressions, CTR)
   - Mobile usability

### Google Analytics
1. Set up GA4 account
2. Add tracking ID to index.html
3. Monitor:
   - User behavior
   - Page performance
   - Conversion goals

### Bing Webmaster Tools
1. Add site
2. Submit sitemap
3. Monitor indexing status

---

## Troubleshooting

### Meta Tags Not Updating
- Ensure SeoService is injected in component
- Check that `updateMetaTags()` is called
- Verify meta tag names match OpenGraph/Twitter standards

### Sitemap Not Found
- Verify `public/sitemap.xml` exists
- Check that Angular build includes public folder
- Ensure server serves static files correctly

### Robots.txt Not Working
- Verify `public/robots.txt` exists
- Check server configuration (no redirects)
- Test with robots.txt validator

### Page Not Indexed
- Check Google Search Console for errors
- Verify canonical URLs
- Check for noindex meta tags
- Test with URL inspection tool

---

## Future Improvements

1. **Hreflang Tags** - For multi-language support
2. **Breadcrumb Schema** - For navigation structure
3. **FAQ Schema** - For FAQ sections
4. **BlogPosting Schema** - If adding blog
5. **Image Optimization** - WebP format, proper sizing
6. **Performance Optimization** - Further Core Web Vitals improvement
7. **AMP Support** - Accelerated Mobile Pages

---

## Resources

- [Google Search Central](https://developers.google.com/search)
- [Schema.org](https://schema.org/)
- [Open Graph Protocol](https://ogp.me/)
- [Twitter Cards](https://developer.twitter.com/en/docs/twitter-for-websites/cards)
- [Web.dev SEO Guide](https://web.dev/lighthouse-seo/)

---

**Last Updated**: January 4, 2026
**Maintained By**: Development Team
