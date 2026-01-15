# Audit Texte Hardcodate în Fișiere TypeScript

**Status**: 🔴 IDENTIFICAT - Necesită implementare  
**Data Audit**: 15 Ianuarie 2026  
**Scopul**: Identificare și planificare pentru traducerea tuturor textelor hardcodate în română din fișierele TypeScript

---

## 📊 Rezumat Audit

### Statistici Generale
- **Total fișiere cu texte hardcodate**: 14 fișiere
- **Total mesaje identificate**: ~90+ mesaje
- **Categorii principale**: Toast messages, Modal messages, Error messages, SEO content

### Distribuție pe Componente/Servicii

| Fișier | Tip Mesaje | Număr Mesaje | Prioritate |
|--------|-----------|--------------|------------|
| landing.component.ts | Toast (success/warning/info/error) | ~35 | 🔴 URGENT |
| treatments.component.ts | Toast (success/error) | ~15 | 🔴 URGENT |
| data-backup.component.ts | Toast (success/error/warning) | ~6 | 🔴 URGENT |
| meds.component.ts | Toast (success/error) | ~2 | 🔴 URGENT |
| measurements.component.ts | Modal errors | ~3 | 🔴 URGENT |
| feeding.component.ts | Modal errors | ~2 | 🔴 URGENT |
| diapers.component.ts | Modal errors | ~1 | 🔴 URGENT |
| diversificare.component.ts | Modal errors | ~1 | 🔴 URGENT |
| upgrade.component.ts | Toast + Modal errors | ~5 | 🔴 URGENT |
| settings.component.ts | Modal errors | ~1 | 🔴 URGENT |
| login.component.ts | Modal confirm | ~1 | 🔴 URGENT |
| header.ts | Modal errors | ~1 | 🔴 URGENT |
| global-error-handler.ts | Toast errors | ~2 | 🔴 URGENT |
| seo.service.ts | SEO meta tags | ~15 | 🟡 MEDIU |

---

## 🔥 Mesaje Critice - Componente Principale

### 1. landing.component.ts (35+ mesaje)

#### Toast Success Messages
```typescript
Line 425: 'Lotul de scutece a fost asignat copilului!'
Line 686: `Alăptare salvată: ${volumeMl}ml`
Line 1025: `Alimentare adăugată: ${volumeMl}ml`
Line 1057: 'Lotul de lapte praf a fost asignat copilului!'
Line 1176: 'Date demo încărcate! Explorează aplicația 🎉'
Line 1199: `Somn înregistrat: ${Math.floor(entry.duration / 60)}h ${entry.duration % 60}m`
Line 1274: 'Scutec înregistrat (fără consum din stoc).'
Line 1307: 'Am scăzut 1 scutec din lotul activ.'
Line 1627: `Somn înregistrat: ${Math.floor(entry.duration / 60)}h ${entry.duration % 60}m`
Line 1936: '✅ Notificări push activate!'
Line 1953: `✅ Interval notificare: ${minutes} minute`
Line 2183: '✅ Doză administrată!'
Line 2236: '✅ Notificări pentru medicamente activate!'
Line 2246: `✅ Notificări setate pentru ${minutes} minute înainte`
```

#### Toast Warning Messages
```typescript
Line 374: '⚠️ Mai ai aproximativ jumătate de cutie. Recomandare: comandă din timp ca să nu rămâi fără stoc.'
Line 566: '⏰ Timer de alăptare a ajuns la 3 ore. Oprit automat pentru siguranță.'
Line 692: 'Activează notificările pentru alerte în background'
Line 699: 'Loghează-te pentru notificări în background'
Line 1281: 'Nu există un lot de scutece asignat. Stocul nu va fi afectat.'
Line 1305: `⚠️ Atenție! Mai ai doar ${remainingStock} scutece rămase. Ia în considerare să cumperi în curând.`
```

#### Toast Info Messages
```typescript
Line 560: `⏱️ Timer de alăptare rulează de ${this.breastfeedingNotificationInterval()} minute. ${this.getBreastfeedingDuration()} acumulat.`
Line 777: `⏱️ Timer de alăptare a depășit ${this.breastfeedingNotificationInterval()} minute în background!`
Line 797: `⏱️ Timer de alăptare reactivat. ${this.getBreastfeedingDuration()} acumulat.`
```

#### Toast Error Messages
```typescript
Line 2131: '❌ Medicamentul a expirat! Nu poate fi administrat.'
Line 2138: (error complex pentru doză expirată)
Line 2162: '❌ Medicamentul a expirat! Nu poate fi administrat.'
```

---

### 2. treatments.component.ts (15+ mesaje)

#### Toast Messages
```typescript
Line 262: 'Afecțiunea este marcată ca vindecată. Marchează ca nevindecată pentru a adăuga medicamente.'
Line 398: 'Tratament actualizat!'
Line 436: 'Tratament adăugat!'
Line 452: 'Tratament șters!'
Line 471: `Tratament marcat ca ${statusLabels[status]}!`
Line 492: `Afecțiune "${condition}" marcată ca vindecată!`
Line 501: `Afecțiune "${condition}" reactivată!`
Line 554: (error pentru doză expirată)
Line 569: form.skipped ? 'Doză marcată ca sărită!' : 'Doză înregistrată!'
Line 677: '✅ Notificări pentru medicamente activate!'
Line 686: `✅ Notificări setate pentru ${minutes} minute înainte`
Line 693: newValue ? '✅ Notificări pentru medicamente activate!' : '❌ Notificări pentru medicamente dezactivate!'
```

---

### 3. data-backup.component.ts (6 mesaje)

```typescript
Line 362: 'Backup urcat cu succes.'
Line 366: 'Nu am putut încărca datele.'
Line 374: 'Conectează-te la Google Drive pentru a descărca datele.'
Line 380: 'Reautentifică-te în Google Drive.'
Line 395: 'Date încărcate din Drive.'
Line 402: (error message dinamic)
```

---

### 4. meds.component.ts (2 mesaje)

```typescript
Line 180: (error message pentru ștergere)
Line 188: '✅ Medicament șters!'
```

---

### 5. measurements.component.ts (3 mesaje - Modal errors)

```typescript
Line 454: modal.openError('Eroare', 'Introduceți o valoare validă')
Line 464: modal.openError('Eroare', 'Data măsurătorii nu poate fi înainte de data nașterii')
Line 469: modal.openError('Eroare', 'Data măsurătorii nu poate fi în viitor')
```

---

### 6. feeding.component.ts (2 mesaje - Modal errors)

```typescript
Line 654: modal.openError('Eroare', `Hrănirea nu poate fi înaintea datei nașterii (${birthDate.toLocaleDateString('ro-RO', ...)})`)
Line 659: modal.openError('Eroare', 'Data hrănirii nu poate fi în viitor')
```

---

### 7. diapers.component.ts (1 mesaj - Modal error)

```typescript
Line 310: modal.openError('Eroare', 'Introduceți valori valide')
```

---

### 8. diversificare.component.ts (1 mesaj - Modal error)

```typescript
Line 200: modal.openError('Eroare', 'Introduceți nume și categorie')
```

---

### 9. upgrade.component.ts (5 mesaje)

```typescript
Line 170: modal.openError('Eroare plată', 'Eroare la inițierea plății.')
Line 187: toast.info('Planul este deja activ.')
Line 193: toast.success(withDate) // mesaj dinamic cu dată
Line 196: modal.openError('Eroare plan', 'Nu am putut programa schimbarea planului.')
Line 216: modal.openError('Eroare plată', 'Eroare la inițierea plății.')
```

---

### 10. settings.component.ts (1 mesaj)

```typescript
Line 102: modal.openError('Eroare plată', err?.message || 'Nu am putut deschide portalul de gestionare.')
```

---

### 11. login.component.ts (1 mesaj - Modal confirm)

```typescript
Line 241: modal.openConfirm(...) // mesaj de confirmare
```

---

### 12. header.ts (1 mesaj)

```typescript
Line 130: modal.openError('Eroare plată', 'Eroare la deschiderea portalului de gestionare.')
```

---

### 13. global-error-handler.ts (2 mesaje)

```typescript
Line 81: 'A apărut o eroare. Verifi-ți datele și încearcă din nou.'
Line 84: 'Eroare de conexiune. Verifică conexiunea la internet.'
```

---

### 14. seo.service.ts (15+ mesaje - SEO Meta Tags)

**Prioritate MEDIE** - Acestea sunt mesaje SEO care probabil vor rămâne în română pentru piața românească, dar ar trebui evaluate.

```typescript
Line 19: defaultDescription = 'Monitorizează dezvoltarea bebelușului: alăptare, biberoane, scutece...'
Line 106-107: SEO tags pentru homepage
Line 119: 'Gestionează ușor programul de vaccinare al copilului tău...'
Line 145: 'Ține evidența zilei schimbărilor de scutece...'
Line 158: 'Urmărește alăptarea și alimentația copilului...'
Line 171: 'Ține evidența somnului copilului tău...'
Line 184: 'Urmărește etapele importante de dezvoltare a copilului...'
Line 197: 'Gestionează medicamentele și tratamentele copilului...'
Line 223: 'Citește politica noastră de confidențialitate...'
```

---

## 🎯 Plan de Implementare

### Faza 4: Toast & Modal Messages (Prioritate URGENTĂ)

#### Pas 1: Crearea Secțiunii `toasts` în i18n
Adăugare în ro.json, en.json, it.json:

```json
"toasts": {
  "success": {
    "diaperBatchAssigned": "Lotul de scutece a fost asignat copilului!",
    "breastfeedingSaved": "Alăptare salvată: {{volume}}ml",
    "feedingSaved": "Alimentare adăugată: {{volume}}ml",
    "formulaBatchAssigned": "Lotul de lapte praf a fost asignat copilului!",
    "demoDataLoaded": "Date demo încărcate! Explorează aplicația 🎉",
    "sleepRecorded": "Somn înregistrat: {{hours}}h {{minutes}}m",
    "diaperRecorded": "Scutec înregistrat (fără consum din stoc).",
    "diaperStockDecreased": "Am scăzut 1 scutec din lotul activ.",
    "notificationsEnabled": "✅ Notificări push activate!",
    "notificationInterval": "✅ Interval notificare: {{minutes}} minute",
    "doseAdministered": "✅ Doză administrată!",
    "medNotificationsEnabled": "✅ Notificări pentru medicamente activate!",
    "medNotificationsBefore": "✅ Notificări setate pentru {{minutes}} minute înainte",
    "medDeleted": "✅ Medicament șters!",
    "treatmentUpdated": "Tratament actualizat!",
    "treatmentAdded": "Tratament adăugat!",
    "treatmentDeleted": "Tratament șters!",
    "treatmentStatus": "Tratament marcat ca {{status}}!",
    "conditionCured": "Afecțiune \"{{condition}}\" marcată ca vindecată!",
    "conditionReactivated": "Afecțiune \"{{condition}}\" reactivată!",
    "doseRecorded": "Doză înregistrată!",
    "doseSkipped": "Doză marcată ca sărită!",
    "backupUploaded": "Backup urcat cu succes.",
    "dataDownloaded": "Date încărcate din Drive.",
    "planActive": "Planul este deja activ."
  },
  "warning": {
    "halfBoxRemaining": "⚠️ Mai ai aproximativ jumătate de cutie. Recomandare: comandă din timp ca să nu rămâi fără stoc.",
    "timerAutoStopped": "⏰ Timer de alăptare a ajuns la 3 ore. Oprit automat pentru siguranță.",
    "enableNotifications": "Activează notificările pentru alerte în background",
    "loginForNotifications": "Loghează-te pentru notificări în background",
    "noDiaperBatch": "Nu există un lot de scutece asignat. Stocul nu va fi afectat.",
    "lowDiaperStock": "⚠️ Atenție! Mai ai doar {{count}} scutece rămase. Ia în considerare să cumperi în curând.",
    "connectGoogleDrive": "Conectează-te la Google Drive pentru a descărca datele.",
    "reauthGoogleDrive": "Reautentifică-te în Google Drive."
  },
  "info": {
    "timerRunning": "⏱️ Timer de alăptare rulează de {{interval}} minute. {{duration}} acumulat.",
    "timerExceeded": "⏱️ Timer de alăptare a depășit {{interval}} minute în background!",
    "timerReactivated": "⏱️ Timer de alăptare reactivat. {{duration}} acumulat."
  },
  "error": {
    "medExpired": "❌ Medicamentul a expirat! Nu poate fi administrat.",
    "uploadFailed": "Nu am putut încărca datele.",
    "genericError": "A apărut o eroare. Verifi-ți datele și încearcă din nou.",
    "connectionError": "Eroare de conexiune. Verifică conexiunea la internet."
  }
}
```

#### Pas 2: Crearea Secțiunii `modals` în i18n

```json
"modals": {
  "errors": {
    "title": "Eroare",
    "invalidValue": "Introduceți o valoare validă",
    "invalidValues": "Introduceți valori valide",
    "dateBeforeBirth": "Data măsurătorii nu poate fi înainte de data nașterii",
    "dateInFuture": "Data măsurătorii nu poate fi în viitor",
    "feedingBeforeBirth": "Hrănirea nu poate fi înaintea datei nașterii ({{birthDate}})",
    "feedingInFuture": "Data hrănirii nu poate fi în viitor",
    "enterNameCategory": "Introduceți nume și categorie",
    "paymentError": "Eroare plată",
    "paymentInitError": "Eroare la inițierea plății.",
    "planError": "Eroare plan",
    "planChangeError": "Nu am putut programa schimbarea planului.",
    "portalError": "Nu am putut deschide portalul de gestionare.",
    "portalOpenError": "Eroare la deschiderea portalului de gestionare.",
    "conditionCured": "Afecțiunea este marcată ca vindecată. Marchează ca nevindecată pentru a adăuga medicamente."
  }
}
```

#### Pas 3: Update Componente - Exemplu landing.component.ts

**ÎNAINTE:**
```typescript
this.toast.success('Lotul de scutece a fost asignat copilului!');
```

**DUPĂ:**
```typescript
this.toast.success(this.translate.instant('toasts.success.diaperBatchAssigned'));
```

**Pentru mesaje cu parametri:**

**ÎNAINTE:**
```typescript
this.toast.success(`Alăptare salvată: ${volumeMl}ml`);
```

**DUPĂ:**
```typescript
this.toast.success(this.translate.instant('toasts.success.breastfeedingSaved', { volume: volumeMl }));
```

---

### Faza 5: SEO Content (Prioritate MEDIE)

**Notă**: SEO content-ul ar putea rămâne în română pentru piața românească. Dacă se dorește suport multi-lingv pentru SEO, va trebui:

1. Crearea secțiunii `seo` în i18n files
2. Update seo.service.ts să folosească TranslateService
3. Implementare logică de detecție limbă pentru SEO tags

**Recomandare**: Implementare doar dacă aplicația va fi lansată pe piețe internaționale.

---

## 📝 Estimări Implementare

### Faza 4: Toast & Modal Messages
- **Fișiere de modificat**: 14 fișiere TypeScript
- **Chei de adăugat**: ~75+ chei în secțiunile `toasts` și `modals`
- **Timp estimat**: 2-3 ore
- **Complexitate**: Medie (multe mesaje cu parametri dinamici)

### Faza 5: SEO Content (Opțional)
- **Fișiere de modificat**: 1 fișier (seo.service.ts)
- **Chei de adăugat**: ~15 chei în secțiunea `seo`
- **Timp estimat**: 30 minute
- **Complexitate**: Scăzută

---

## ✅ Checklist Implementare

### Pregătire
- [ ] Creare secțiune `toasts` în ro.json, en.json, it.json
- [ ] Creare secțiune `modals` în ro.json, en.json, it.json
- [ ] Verificare toate mesajele identificate în acest audit

### Componente - Toast Messages
- [ ] landing.component.ts (35+ mesaje)
- [ ] treatments.component.ts (15 mesaje)
- [ ] data-backup.component.ts (6 mesaje)
- [ ] meds.component.ts (2 mesaje)
- [ ] upgrade.component.ts (2 toast mesaje)

### Componente - Modal Messages
- [ ] measurements.component.ts (3 mesaje)
- [ ] feeding.component.ts (2 mesaje)
- [ ] diapers.component.ts (1 mesaj)
- [ ] diversificare.component.ts (1 mesaj)
- [ ] upgrade.component.ts (3 modal mesaje)
- [ ] settings.component.ts (1 mesaj)
- [ ] login.component.ts (1 mesaj)
- [ ] header.ts (1 mesaj)

### Servicii & Core
- [ ] global-error-handler.ts (2 mesaje)
- [ ] seo.service.ts (15 mesaje - OPȚIONAL)

### Verificare Finală
- [ ] Build fără erori: `npm run build`
- [ ] Test funcțional: toate mesajele se afișează corect
- [ ] Test switch limbă: mesajele se schimbă în EN/IT
- [ ] Documentare: Update I18N_PHASE4_COMPLETE.md

---

## 🎯 Următorii Pași

1. **Decizie**: Continuăm cu Faza 4 (Toast & Modal messages)?
2. **Prioritizare**: Care componente implementăm primele? (Recomandare: landing.component.ts ca fiind cel mai folosit)
3. **SEO**: Implementăm și Faza 5 sau rămânem cu SEO în română?

**Recomandare**: Implementare Faza 4 completă pentru consistență i18n la nivel de aplicație.

---

**Audit realizat de**: GitHub Copilot  
**Data**: 15 Ianuarie 2026  
**Status**: ✅ COMPLET - Gata pentru implementare
