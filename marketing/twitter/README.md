# Twitter/X promo pack

Pachet cu texte si screenshoturi din aplicatie pentru postari calme, fara ton agresiv.

## Twitter/X videos

Video-urile verticale pentru Twitter/X sunt generate automat in engleza, cu screenshoturi EN si audio local:

```powershell
npm run marketing:twitter:videos
npm run marketing:twitter:videos:abtest
```

Clipuri pe o singura functionalitate:

```powershell
npm run marketing:twitter:videos:feature:feeding
npm run marketing:twitter:videos:feature:sleep
npm run marketing:twitter:videos:feature:diapers
npm run marketing:twitter:videos:feature:temperature
npm run marketing:twitter:videos:feature:medicine
npm run marketing:twitter:videos:feature:treatments
npm run marketing:twitter:videos:feature:formula
npm run marketing:twitter:videos:feature:growth
```

Rezultatele se scriu in `marketing/twitter/<slug>/<run-id>/` si includ MP4, `caption.en.txt`, `hashtags.en.txt`, `cover.en.jpg`, `contact-sheet.en.jpg` si `run-metadata.json`.

Ordine recomandata pentru un thread:
1. `01-overview`
2. `02-somn`
3. `03-medicamente`
4. `04-stocuri`
5. `05-temperatura`
6. `06-crestere`

Pentru o singura postare tip carousel, foloseste maxim 4 imagini: `01-overview`, `02-somn`, `03-medicamente`, `04-stocuri`.

Fiecare folder contine:
- `postare.txt` - varianta RO pastrata pentru compatibilitate.
- `postare.ro.txt` si `postare.en.txt`
- `hooks.ro.txt` si `hooks.en.txt`
- `alt-text.txt` - varianta RO pastrata pentru compatibilitate.
- `alt-text.ro.txt` si `alt-text.en.txt`
- `screenshot.ro.png`, `screenshot.en.png`
- `screenshot.png` - varianta RO pastrata pentru compatibilitate.

Capturile sunt facute in mod demo PRO, ca thread-ul sa arate functiile disponibile, nu starea de paywall.
