# Social content pack

Pachet de continut pentru Bebelul Meu.

Platforme:
- `twitter/` - postari scurte pentru Twitter/X, RO si EN, cu screenshoturi.
- `facebook/` - texte mai ample pentru Facebook, RO si EN, cu screenshoturi.
- `instagram/` - Reels generate automat in romana.
- `facebook/` - include si Facebook Reels generate automat in romana.
- `twitter/` - include si video-uri verticale pentru Twitter/X generate automat in engleza.
- `tiktok/` - caption, voice-over, shot list si video-uri verticale cu audio.

Automatizare:
- `npm run marketing:social` regenereaza capturile RO/EN si apoi continutul.
- `npm run marketing:social:screenshots` regenereaza doar screenshoturile RO/EN.
- `npm run marketing:social:content` regenereaza textele si copiaza imaginile.
- `npm run marketing:social:check` valideaza limitele principale si fisierele generate.
- `npm run marketing:instagram:reels` genereaza Reels RO pentru toate functionalitatile.
- `npm run marketing:facebook:reels` genereaza Facebook Reels RO pentru toate functionalitatile.
- `npm run marketing:twitter:videos` genereaza video-uri Twitter/X in engleza pentru toate functionalitatile.

Screenshoturile sursa sunt cele din `marketing/twitter/*/screenshot.ro.png` si `screenshot.en.png`.
Capturile sunt regenerate cu un utilizator demo PRO, astfel incat sa prezinte functionalitatile premium active, fara badge-uri PRO pe functii blocate si fara carduri de upgrade.

Pentru variante A/B:
- `npm run marketing:instagram:reels:abtest`
- `npm run marketing:facebook:reels:abtest`
- `npm run marketing:twitter:videos:abtest`
