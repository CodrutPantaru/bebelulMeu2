# Facebook promo pack

Texte mai ample pentru postari Facebook, in romana si engleza.

## Facebook Reels

Reels generate automat in romana, cu screenshoturi noi si audio local:

```powershell
npm run marketing:facebook:reels
npm run marketing:facebook:reels:abtest
```

Clipuri pe o singura functionalitate:

```powershell
npm run marketing:facebook:reels:feature:feeding
npm run marketing:facebook:reels:feature:sleep
npm run marketing:facebook:reels:feature:diapers
npm run marketing:facebook:reels:feature:temperature
npm run marketing:facebook:reels:feature:medicine
npm run marketing:facebook:reels:feature:treatments
npm run marketing:facebook:reels:feature:formula
npm run marketing:facebook:reels:feature:growth
```

Rezultatele Reels se scriu in `marketing/facebook/<slug>/<run-id>/`.

Fiecare folder contine:
- `postare.ro.txt`
- `postare.en.txt`
- `hooks.ro.txt`
- `hooks.en.txt`
- `alt-text.ro.txt`
- `alt-text.en.txt`
- `screenshot.ro.png`
- `screenshot.en.png`
- `screenshot.png` - varianta RO pastrata pentru compatibilitate
