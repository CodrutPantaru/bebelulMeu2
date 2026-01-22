# Cloudflare Country-Based Language Selection

## 🌍 Overview

Implementat auto-selectare a limbii pe baza țării detectate din cookie-ul Cloudflare. Pentru utilizatorii noi (care nu au salvat o limbă), limba va fi setată automat în funcție de țara din care accesează site-ul.

## 🎯 Behavior

### Pentru utilizatori noi (fără limbă salvată):
1. App detectează țara din `cf-ipcountry` cookie (Cloudflare)
2. Mapează țara la limba corespunzătoare
3. Setează limba default automat
4. Utilizatorul poate schimba limba oricând din settings

### Pentru utilizatori existenți (cu limbă salvată):
- Limba salvată în `localStorage` se respectă
- **Nu** se suprascrie cu limba țării

### Dacă Cloudflare nu detectează țara:
- Se folosește limba browser-ului
- Fallback la română dacă nu e disponibilă

## 🗺️ Maparea Țară → Limbă

| Țară | Limbă |
|------|-------|
| RO (România) | RO |
| US, GB, AU, NZ, IE, etc. | EN |
| FR, BE | FR |
| IT | IT |
| ES, MX, AR, BR | ES |
| DE, AT, CH | DE |
| NL | NL |
| PL | PL |
| PT | PT |
| Alte țări europene | RO (fallback) |
| Japan, Korea, India, etc. | EN |

## 📝 Modificări

### CloudflareCountryService
**Metoda nouă:**
```typescript
getDefaultLanguageForCountry(countryCode: string | null): string
```
- Mapează codul țării la codul limbii
- Returnează 'ro' ca fallback
- Supported 9 limbi

### I18nService
**Logică actualizată în `initializeLanguage()`:**
1. Verifică dacă utilizatorul a salvat o limbă
2. Dacă NU a salvat:
   - Obține țara din CloudflareCountryService
   - Mapează țara la limbă
   - Setează limba automat
3. Logheaza decizia în console: `[I18n] Setting default language from country RO: ro`

## 🔄 Flux de Inițializare

```
App Start
    ↓
I18nService.init()
    ↓
checkSavedLanguage()
    ↓
    ├─ Limba salvată? → Folosește aceea (NU o schimba)
    │
    └─ Limba NU salvată? 
        ↓
        getCloudflareCountry()
        ↓
        ├─ Țara detectată? → mapeareTărăLimba() → setLanguage()
        │
        └─ Țara NU detectată? → browserLanguage() → setLanguage()
```

## 💻 Cod Exemplu

### În componente, accesând țara:
```typescript
const country = this.cloudflareCountry.getGeoInfo().country; // "RO"
const language = this.cloudflareCountry.getDefaultLanguageForCountry(country); // "ro"
```

### Verificare în console:
```javascript
// Vezi ce limbă default s-a setat
ng.probe(document.querySelector('app-root'))
  .injector.get(I18nService)
  .getLanguage() // "ro", "en", etc.

// Vezi ce țară s-a detectat
ng.probe(document.querySelector('app-root'))
  .injector.get(CloudflareCountryService)
  .getGeoInfo() // { country: "RO", supported: true }
```

## 🧪 Testing

### Test 1: Utilizator nou din România
1. Clear localStorage
2. Simulează `cf-ipcountry=RO` cookie (cu VPN sau Cloudflare actual)
3. Reload pagina
4. Check console: `[I18n] Setting default language from country RO: ro`
5. App ar trebui să fie în română

### Test 2: Utilizator nou din UK
1. Clear localStorage
2. Simulează `cf-ipcountry=GB` cookie
3. Reload
4. Check console: `[I18n] Setting default language from country GB: en`
5. App ar trebui să fie în engleză

### Test 3: Utilizator existent
1. Setează limbă en în settings
2. Clear `cf-ipcountry` cookie
3. Reload
4. Limba ar trebui să rămână engleza (NU se schimbă)

### Test 4: Fără Cloudflare cookie
1. Remove `cf-ipcountry` cookie
2. Reload
3. Se va folosi limba browser-ului (navigator.language)

## 📋 Store Selection (Future)

Utilizatorul a menționat că dorește și **auto-selectare store** pe baza țării. Momentan:
- ✅ Limba este auto-selectată per țară
- ⏳ Store selection ar putea folosi aceeași logică când va fi nevoie

**Pasul următor:** Dacă doriți și store auto-selection, putem adăuga:
```typescript
getDefaultStoreForCountry(countryCode: string | null): 'bebelulmeu' | 'miobebe' {
  // Auto-select based on country
  // E.g., all countries → 'miobebe' (ad-supported)
}
```

## 🔐 Privacy

- ✅ Țara din cookie-ul Cloudflare nu e PII
- ✅ Se folosește doar pentru auto-selectare limbă
- ✅ Nu se stochează în localStorage
- ✅ Nu se trimite către servere externe

## 🚀 Production Notes

- **Effective:** Imediat după deploy
- **Backwards compatible:** Utilizatorii cu limbă salvată nu sunt afectați
- **Zero breaking changes:** Funcționează pe toate build-urile (ads și premium)
- **Performance:** Zero overhead - detecție sincronă la init

## 🎯 Summary

**Ce se schimbă:**
- Utilizatorii noi vor vedea app în limba țării lor automat
- Utilizatorii existenți nu sunt afectați
- Limba poate fi schimbată oricând manual din settings

**Beneficii:**
- UX mai bun pentru utilizatori noi (limbă corectă automat)
- Reducere friction la onboarding
- Aliniare cu Cloudflare geo-targeting strategy

---

**Status:** ✅ Ready for production
**Impact:** Low risk, high UX benefit
**Deployment:** Immediate
