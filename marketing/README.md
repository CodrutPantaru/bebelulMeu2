# Social content pack

Pachet de continut pentru Bebelul Meu.

Platforme:
- `twitter/` - postari scurte pentru Twitter/X, RO si EN, cu screenshoturi.
- `facebook/` - texte mai ample pentru Facebook, RO si EN, cu screenshoturi.
- `tiktok/` - caption, voice-over si shot list pentru clipuri scurte, RO si EN, cu cover image.

Automatizare:
- `npm run marketing:social` regenereaza capturile RO/EN si apoi continutul.
- `npm run marketing:social:screenshots` regenereaza doar screenshoturile RO/EN.
- `npm run marketing:social:content` regenereaza textele si copiaza imaginile.
- `npm run marketing:social:check` valideaza limitele principale si fisierele generate.

Screenshoturile sursa sunt cele din `marketing/twitter/*/screenshot.ro.png` si `screenshot.en.png`.
Capturile sunt regenerate cu un utilizator demo PRO, astfel incat sa prezinte functionalitatile premium active, fara badge-uri PRO pe functii blocate si fara carduri de upgrade.
