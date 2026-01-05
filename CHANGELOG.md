# Changelog

Toate schimbările notabile ale proiectului sunt documentate în acest fișier.

## [1.3.1] - 2026-01-05

### Optimizări Production
- **Cleanup console logs** - Eliminate toate console.log, console.error, console.warn și console.info din întreaga aplicație pentru production readiness
- **Silent error handling** - Păstrate try-catch blocks dar fără logging în consolă, pentru performanță îmbunătățită
- **Global error handler** - Simplificat pentru production, fără debug output în consolă

### Componente optimizate
- Landing, Measurements, Header, Upgrade, Settings, Login, Export PDF
- Timeline, Modal Layout

### Servicii optimizate  
- Push Notification Service - Eliminat logging pentru Service Worker și subscriptions
- Storage Service - Eliminat logging pentru sincronizare și operații Drive
- Google Drive Service - Eliminat logging pentru upload/download și cache operations
- Formula, Vaccine, Teething, Medicine, Measurement, Feeding, Diversificare, Diaper, Development
- Changelog, Demo Data, Analytics, Supabase, PWA Services
- Global Error Handler - Eliminat console logging în development și production

### Beneficii
- ✅ Cod mai curat și profesional
- ✅ Performanță îmbunătățită (fără overhead de logging)
- ✅ Dimensiune bundle redusă
- ✅ Production-ready pentru deployment

## [1.3.0] - 2026-01-05

### Noutăți
- **Sistem îmbunătățit de gestionare scutece** - Funcționalitate extinsă pentru urmărirea și gestionarea scutecelor
- **Asignare simplificată** - Modal elegant pentru asignarea rapidă a loturilor de scutece copiilor
- **Alertă stoc scăzut** - Notificări automate când stocul de scutece ajunge la 20 sau mai puțin
- **Link afiliat inteligent** - Redirectare automată către magazin când scutecele se termină
- **Design premium pentru carduri stoc** - Carduri de scutece și lapte praf redesenate cu stil modern și elegant
- **Status vizual prin culoare** - Cardurile își schimbă culoarea în funcție de stare (critic/roșu, scăzut/galben, ok/verde)
- **Secțiune copii asignați** - Badge full-width cu emoji 👶 și dropdown pentru gestionarea copiilor asignați
- **Recomandări milestone** - Adăugate sugestii practice pentru toate etapele de dezvoltare (0-36 luni)

### Îmbunătățiri funcționale
- **Buton contextual în Landing** - Buton "Scade 1 scutec din stoc" când există lot asignat sau "Asignează un lot de scutece" când nu există
- **Modal de asignare scutece** - Listă cu loturi disponibile (cu stoc > 0 și neasignate copilului), cu informații despre brand, mărime și stoc
- **Modal avertizare stoc epuizat** - Popup cu opțiune de cumpărare când ajungi la 0 scutece
- **Restricție asignare unică** - Un copil poate fi asignat doar unui singur lot activ de scutece
- **Modal "Folosit de"** - Interfață îmbunătățită pentru vizualizarea și gestionarea copiilor asignați unui lot
- **Asignare copii lapte praf** - Modal pentru selectarea copiilor care folosesc fiecare lot de lapte praf
- **Timeline vaccinuri** - Eliminat clopotelul de reminder pentru vaccinurile deja efectuate
- **Calcule stoc îmbunătățite** - Afișare doar a intervalului de greutate fără etichete textuale redundante
- **Children badge prominent** - Număr de copii afișat clar cu opțiune de gestionare rapidă

### Îmbunătățiri design
- **Gradient glass effect** - Carduri cu fundal translucid și gradient overlay pentru aspect premium
- **Header simplificat** - Format "Brand - Greutate" fără pill-uri redundante
- **Butoane subtile** - Acțiuni cu fundal alb și borduri colorate pentru aspect mai curat
- **Info tiles** - Date organizate în tile-uri cu icon, label și valoare pentru claritate maximă
- **Status integrat** - Eliminat pill-ul de status separat, culoarea cardului indică starea stocului
- **Carduri scutece** - Design complet renovat cu status color-coding și informații organizate
- **Carduri lapte praf** - Același stil premium ca scutecele pentru consistență vizuală
- **Acțiuni carduri** - Butoane "Adaugă stoc" și "Șterge" cu design minimal și elegant
- **Badge copii** - Secțiune dedicată full-width sub header pentru vizibilitate maximă

### Îmbunătățiri UX
- **Oprire propagare evenimente** - Click pe butoane de acțiune nu mai deschide drawer-ul copilului
- **Validări inteligente** - Verificare automată a stocului înainte de scădere
- **Feedback vizual** - Toast messages pentru success, warning și erori
- **Design consistent** - Toate butoanele și modalele folosesc tema vizuală a aplicației

### Eliminări
- ❌ Butoane +/- din carduri scutece - Simplificare interfață
- ❌ Etichete mărime textuale - Păstrat doar intervalul de greutate numeric
- ❌ Secțiuni sugestii/recomandări - Informații redundante eliminate din carduri
- ❌ Status pill separat - Înlocuit cu culoarea cardului
- ❌ Clopotel reminder vaccinuri efectuate - Afișat doar pentru vaccinuri viitoare

### Fixes
- Corectată problema unde click pe "Folosește scutec" deschidea drawer-ul copilului
- Rezolvată afișarea modalului "Folosit de" care era poziționat incorect în structura HTML
- Corectată logica de afișare a loturilor disponibile în modalul de asignare
- Corectată duplicarea modalului de ștergere în componenta lapte praf
- Rezolvată problema cu proprietățile Child model în modalul de asignare
- Corectată denumirea signal-ului assignSelection în formula component

---

## [1.2.0] - 2026-01-05

### Noutăți
- **Ferestre redesenate** - Toate ferestrele de dialog au acum un aspect uniform și elegant
- **Validare îmbunătățită** - Câmpurile obligatorii sunt marcate cu (*) și butonul de salvare se activează doar când toate datele sunt completate corect
- **Interfață mai rafinată** - Design mai curat și mai modern pentru toate formularele
- **Experiență consistentă** - Toate secțiunile aplicației folosesc același stil vizual

### Îmbunătățiri interfață
- **Anteturi mai compacte** - Antetele ferestrelor și aplicației ocupă mai puțin spațiu pentru mai mult conținut vizibil
- **Design mai fin** - Aspect mai rafinat și mai profesional
- **Blocare derulare** - Când o fereastră este deschisă, fundalul nu mai poate fi derulat accidental
- **Spațiere optimizată** - Elementele sunt mai bine aranjate pentru o navigare mai plăcută

### Secțiuni actualizate
- ✅ Medicamente - Validare automată pentru nume și termen de valabilitate
- ✅ Scutece - Verificare completitudine date (mărime, brand, stoc)
- ✅ Lapte Praf - Calculare automată a porțiilor disponibile din greutatea cutiei
- ✅ Vaccinări - Asigurare că numele și data sunt completate
- ✅ Măsurări - Verificare tip, valoare și dată
- ✅ Alimentație - Control cantitate și oră
- ✅ Diversificare - Validare nume aliment, categorie și etapă
- ✅ Somn - Verificare dată și ore de somn
- ✅ Progres Dezvoltare - Afișare statistici clare și ușor de înțeles
- ✅ Adăugare/Editare Copil - Câmpuri verificate pentru nume și dată nașterii
- ✅ Numere Utile - Gestionare completă cu adăugare, editare și organizare

---

## [1.1.1] - 2026-01-05

### Features
- **Drawer Persistence** - Drawer-ul copilului rămâne deschis când revii din secțiuni (vaccinări, măsurători, etc.)

### Fixes
- Îmbunătățiri UX pentru navigare
- Optimizări pentru flow-ul de utilizare

---

## [1.1.0] - 2026-01-05

### Features
- **PDF Export Page** - Interfață completă pentru export rapoarte PDF cu preview pe desktop/tabletă
- **Mobile Summary Cards** - Afișare rezumat pe dispozitive mobile (măsurători, somn, mese, vaccinări)
- **Desktop Full Preview** - Preview complet cu tabele și detalii pe tabletă/desktop
- **Dynamic Filters** - Selectare perioadă și secțiuni de inclus în raport
- **Export Statistics** - Statistici calculate: greutate/zi, ore somn/noapte, mese în interval
- **Print to PDF** - Buton de export direct în PDF cu layout profesional

### Fixes
- Îmbunătățiri de stabilitate în interfață
- Optimizări de performanță
- Corectări ale bug-urilor de afișare
- Fixes pentru date invalide

---

## [1.0.0] - 2025-12-01

### Features
- **Multi-child Support** - Aplicație pentru gestionarea mai multor copii
- **Measurements Tracking** - Înregistrare greutate, înălțime, perimetru cap
- **Sleep Tracking** - Urmărire somn cu durata și calitate
- **Feeding Log** - Jurnal alimentație cu tip și volum
- **Vaccine Schedule** - Calendar vaccinări cu status
- **Teething Tracker** - Tracking dinți cu dată
- **Development Milestones** - Înregistrare etape dezvoltare
- **Google Drive Sync** - Sincronizare automată date
- **Medicine Reminder** - Notificări pentru medicamente
- **Diaper Tracking** - Jurnal scutece
- **Formula Stock** - Inventar lapte praf
- **Diversification** - Introducere alimente
- **PWA Support** - Aplicație instalabilă offline
- **Dark Mode** - Suport mod noapte
- **Onboarding** - Ghid configurare inițială
- **Demo Mode** - Date de demo pentru testare

### Fixes
- Bug fixes și optimizări performance

---

## Notes

**Format Versioning**: Semantic Versioning (MAJOR.MINOR.PATCH)

- **MAJOR**: Schimbări mari, breaking changes
- **MINOR**: Noi features, backward compatible
- **PATCH**: Bug fixes și mici îmbunătățiri
