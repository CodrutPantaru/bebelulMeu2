# TikTok content pack

Continut pentru clipuri scurte in romana si engleza.

## Generare automata

Prima data, descarca pachetul local de audio:

```powershell
npm run marketing:tiktok:audio
```

Comanda principala, fara inputuri:

```powershell
npm run marketing:tiktok:auto
```

Aceasta porneste serverul Angular o singura data, genereaza automat clipurile presetate si scrie lista rezultatului in:

- `marketing/tiktok/auto-batches/latest.json`
- `marketing/tiktok/auto-batches/<batch-id>/manifest.json`
- `marketing/tiktok/auto-batches/<batch-id>/videos.txt`

Presetul automat genereaza:
- un clip promo general, cu profil copil `auto`
- un clip natural de functionalitati, cu model baiat
- clipuri separate pentru fiecare functionalitate, cu variante de folosire

Fiecare rulare foloseste seed nou, date noi si screenshoturi noi. Nu trebuie ales config, seed, profil sau folder de output.
Pentru clipurile pe functionalitati, generatorul alege automat si formatul creativ: problema concreta, doua metode de folosire, speed-run, checklist sau mini poveste de rutina. Primul cadru se schimba si el: poate fi intrebare mare, preview cu ecran din app, timeline de rutina, checklist sau flow rapid. Astfel, clipurile nu mai au aceeasi structura sau aceeasi coperta de fiecare data.
Generatorul include automat muzica de fundal locala, cu volum redus si fade-out. Piesele sunt descarcate in `marketing/tiktok/audio/`, sunt ignorate de Git si sunt folosite doar integrate in MP4.

Pentru doar campania principala:

```powershell
npm run marketing:tiktok:campaign
```

Pentru toate clipurile pe functionalitati:

```powershell
npm run marketing:tiktok:features
```

Pentru un pachet de test cu 3 variante creative pentru fiecare functionalitate:

```powershell
npm run marketing:tiktok:abtest
```

Aceeasi automatizare poate genera si exporturi pentru alte platforme:

```powershell
npm run marketing:instagram:reels
npm run marketing:facebook:reels
npm run marketing:twitter:videos
```

Instagram si Facebook folosesc romana. Twitter/X foloseste engleza si screenshoturi EN.

Clipuri pe o singura functionalitate, fara alte argumente:

```powershell
npm run marketing:tiktok:feature:feeding
npm run marketing:tiktok:feature:sleep
npm run marketing:tiktok:feature:diapers
npm run marketing:tiktok:feature:temperature
npm run marketing:tiktok:feature:medicine
npm run marketing:tiktok:feature:treatments
npm run marketing:tiktok:feature:formula
npm run marketing:tiktok:feature:growth
```

Functionalitatile folosesc capturi de flux, nu doar pagini statice. De exemplu, hranirea include cardul rapid din homepage, formularul din pagina Hrana si istoricul/graficul. Scutecele includ schimbarea rapida si adaugarea unui pachet. Tratamentele includ adaugarea tratamentului si doza rapida.

Daca o functionalitate are 0 views sau clipurile par prea asemanatoare, ruleaza pachetul A/B test si posteaza doar variantele care arata diferit in primele doua secunde. Fiecare varianta salveaza formatul ales in `run-metadata.json`, campul `creativeVariant`.

## Preseturi individuale

```powershell
npm run marketing:tiktok:promo
npm run marketing:tiktok:functionalitati
```

Profilul copilului pentru capturi poate fi suprascris doar daca vrei control manual:

```powershell
python scripts\generate-promo-video.py --config marketing\tiktok\promo-bebelulmeu.generated.ro.json --child-profile boy
```

Fiecare folder contine:
- MP4-ul final
- `caption.<lang>.txt`
- `script.<lang>.txt`
- `shot-list.<lang>.txt`
- `hashtags.<lang>.txt`
- `cover.<lang>.jpg`
- `contact-sheet.<lang>.jpg`
- `run-metadata.json`
