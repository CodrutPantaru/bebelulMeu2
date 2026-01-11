# Changelog

## [1.0.2] - 2026-01-11

### Actualizări vizibile (non-tehnice)
- Iconițe actualizate la SVG și palete de culori mai clare pentru instrumente
- Aplicația ține minte copilul selectat; dacă nu e niciunul, se alege automat primul
- Acces imediat la Vaccinări, Măsurători și Diversificare la intrare (unde este permis)
- Butoane „Șterge copilul” disponibile în instrumente, cu scroll automat sus după acțiuni
- Animații discrete la schimbarea copilului și în cercurile de selecție
- Corecție de limbă: „După 10 minute: ~10 ml/min pentru ambii sâni”
- Simplificare export: am eliminat prețul scutecelor din formulare și toate costurile din PDF

## [1.0.1] - 2026-01-09

### Îmbunătățiri UX
- Butoanele de editare și ștergere din istoricul somnului sunt acum întotdeauna vizibile (fără nevoie de hover)
- Butoane mai responsive și ușor de utilizat pe dispozitive mobile

### Gestionare Tratamente
- Poți marca condițiile medicale ca "Vindecate" cu un singur tap
- Condiții vindecate pot fi reactivate oricând
- Medicamentele noi sunt blocate pentru condițiile marcate vindecate (ăștept reactivare)

### Noi Setări Configurabile
- Pagină de setări separată și reorganizată pentru mai multă claritate
- Intervale personalizate de notificare pentru alăptare și medicamente (oprit, 15 min, 30 min)
- Viteză de curgere personalizată pentru fiecare sân (5-60 ml/min)
- Mod de calcul al volumului de lapte: după timp, după vârstă, mixt, sau volum fix
- Volum fix personalizat de lapte (10-300 ml) pe sesiune

### UI Improvements
- Etichete constante în limba română pentru toate opțiunile
- Preferințe salvate automat în telefonul tău (funcționează offline)
- Interfață mai curată și mai ușor de navigat

## [1.0.0] - 2026-01-07

Lansarea oficială a BebelulMeu. Tot ce ai nevoie într-o singură aplicație pentru copii.

### Features
- Backup și recuperare în Google Drive a copiilor
- Multi-child profiles cu copil activ și merge guest→cont la login
- PWA instalabilă cu service worker și suport offline
- Copii: creare/editare, activeChildId persistent
- Sleep tracking: intervale cu durată și calitate
- Diaper log: jurnal scutece + stocuri cu alerte low/zero și lot pe copil
- Formula stock: loturi cu asignare copii și badge-uri de stare
- Vaccines: calendar/status; fără reminder pentru dozele făcute
- Plata sigura cu Stripe

### Funcționalități Pro
- Măsurători detaliate (greutate, înălțime, perimetru cap, istoric complet)
- Alimentație completă + timere de alăptare cu notificări
- Plan de diversificare cu alimente și etape
- Monitorizare dințișori
- Etape de dezvoltare cu recomandări
- Tratamente/medicație cu notificări
- Exporturi PDF cu statistici detaliate
- Notificări grupate în Setări, cu opțiune de dezactivare
