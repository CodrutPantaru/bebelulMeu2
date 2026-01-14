# i18n Translation Reference - BebelulMeu

## Summar Proces Completat

Am tradus următoarele componente cu succes:
- ✅ `src/app/app.html` - 21 stringuri
- ✅ `src/app/components/header/header.html` - 24 stringuri
- ✅ `src/app/components/page-footer/page-footer.component.html` - 1 string
- ✅ `src/app/components/login/login.html` - 2 stringuri
- ✅ `src/app/components/forgot-password/forgot-password.html` - 4 stringuri
- ✅ `src/app/components/reset-password/reset-password.html` - 6 stringuri

**Total tradus: 58 stringuri**

---

## Componente Rămase de Tradus

1. `src/app/components/sleeping/sleeping.component.html`
2. `src/app/components/teething/teething.component.html`
3. `src/app/components/meds/meds.component.html`
4. `src/app/components/treatments/treatments.component.html`
5. `src/app/components/measurements/measurements.component.html`
6. `src/app/components/timeline/timeline.component.html`
7. `src/app/components/settings/settings.component.html`
8. `src/app/components/data-backup/data-backup.component.html`
9. `src/app/components/upgrade/upgrade.component.html`
10. `src/app/components/shared/modal-layout/modal-layout.component.html`
11. `src/app/components/shared/chart-view/chart-view.component.html`
12. `src/app/components/install-modal/install-modal.component.html`
13. `src/app/components/privacy/privacy.component.html`

---

## Procesul de Traducere - Pas cu Pas

### 1. **Identificare Stringuri Hardcodate**

Caută în template pentru:
- Texte în limba engleză sau română direct în HTML
- Texte în atribute (placeholder, title, aria-label)
- Texte în condiții `{{ isLoading ? 'Text hardcodat' : ... }}`

**Exemple:**
```html
<!-- ❌ GREȘIT - Text hardcodat -->
<button>Salvează</button>
<input placeholder="Introdu email">
<span [title]="'Informație'">Info</span>

<!-- ✅ CORECT - Cu translate pipe -->
<button>{{ 'common.save' | translate }}</button>
<input [placeholder]="'common.email' | translate">
<span [title]="'common.info' | translate">Info</span>
```

### 2. **Identifica Secțiunea pentru Cheie**

Determină în ce secțiune din i18n îi aparține stringul:

| Secțiune | Utilizare | Exemple Chei |
|----------|-----------|--------------|
| `common` | Texte globale | save, cancel, loading, error |
| `auth` | Autentificare | login, register, password, email |
| `header` | Header component | install, settings, logout |
| `landing` | Landing page | quickActions, useDiaper, born |
| `menu` | Menu items | monthlyReports, settings |
| `feature` | Feature-specific | (ex. sleeping, meds, etc.) |

### 3. **Crează Cheile de Traducere**

**Format pentru chei:**
- Folosiți camelCase
- Descriptive și semantice
- Structurate ierarhic cu puncte

```json
{
  "common": {
    "save": "Salvează",
    "cancel": "Anulează"
  },
  "sleeping": {
    "startSleep": "Începe somnul",
    "endSleep": "Sfârșit somn",
    "duration": "Durată"
  }
}
```

### 4. **Înlocuiește în Template**

```html
<!-- Text simplu -->
<span>Textul vechi</span>
→ <span>{{ 'section.key' | translate }}</span>

<!-- Atribute -->
<input placeholder="Textul vechi">
→ <input [placeholder]="'section.key' | translate">

<button [title]="'Textul vechi'">
→ <button [title]="'section.key' | translate">

<!-- Expresii cu condiții -->
{{ isLoading ? 'Se încarcă...' : 'Salvează' }}
→ {{ isLoading ? ('common.loading' | translate) : ('common.save' | translate) }}
```

### 5. **Adaugă Chei în Trei Fișiere i18n**

Adaugă **exact aceleași chei** în:
1. `src/assets/i18n/ro.json` - cu texte în **ROMÂNĂ**
2. `src/assets/i18n/en.json` - cu texte în **ENGLEZĂ**
3. `src/assets/i18n/it.json` - cu texte în **ITALIANĂ**

**Exemplu:**

`ro.json`:
```json
{
  "sleeping": {
    "startSleep": "Începe somnul"
  }
}
```

`en.json`:
```json
{
  "sleeping": {
    "startSleep": "Start sleep"
  }
}
```

`it.json`:
```json
{
  "sleeping": {
    "startSleep": "Inizia il sonno"
  }
}
```

---

## Template pentru Adăugare Chei în i18n

Locul exact unde trebuie adăugate noile chei:

**În fiecare fișier (ro.json, en.json, it.json):**

```json
"section": {
  "existingKey": "...",
  /* ADAUGĂ NOILE CHEI AICI */
  "newKey1": "valoare",
  "newKey2": "valoare",
  "nextExistingKey": "..."
}
```

---

## Verificare Finală

După ce termini traducerile:

1. **Verifica sintaxa JSON:**
   ```bash
   # Asigură-te că JSON-ul este valid
   # Fără virgule lipsă sau paranteze nepereche
   ```

2. **Verifica erori în compilare:**
   ```bash
   npm run build
   # sau în VS Code: Run > Run Build Task
   ```

3. **Verifica stringuri rămase hardcodate:**
   ```powershell
   # Cauta pattern-uri de text hardcodat
   $patterns = @(
     '>[A-ZĂÂÎȘȚ][a-zăâîșț]+\s[a-zăâîșț]+<',  # Text în HTML tags
     'placeholder="[^{]*[A-ZĂÂÎȘȚ]',           # Placeholder-uri
     'title="[^{]*[A-ZĂÂÎȘȚ]'                  # Title attributes
   )
   
   foreach ($file in (Get-ChildItem -Path "src/app" -Filter "*.html" -Recurse)) {
     foreach ($p in $patterns) {
       Select-String -Path $file.FullName -Pattern $p | Write-Host
     }
   }
   ```

---

## Structura Secțiuni i18n Existente

### common
- Utilizate pe întreg site-ul
- Chei: email, password, save, cancel, loading, error, success, back, etc.

### auth
- Pentru componente de autentificare
- Chei: login, register, forgotPassword, resetPassword, etc.

### header
- Pentru header component
- Chei: install, settings, logout, upgradeToPro, etc.

### landing
- Pentru landing component (dashboard)
- Chei: quickActions, useDiaper, vaccinations, measurements, etc.

### menu
- Pentru meniu dropdown
- Chei: monthlyReports, exportPdf, account, settings, etc.

### badge
- Pentru badge-uri de status
- Chei: pro, trial, free

### app
- Pentru componente la nivel de app (app.html)
- Chei: syncChoice, syncConfirm, proSuccess

### (DE CREAT) sleeping, teething, meds, etc.
- Pentru fiecare feature component

---

## Convenții Numire Chei

```
// Buttons
buttonLabel: "Salvează"
submitButton: "Trimite"
cancelButton: "Anulează"

// Labels
label: "Etichetă"
description: "Descriere"
title: "Titlu"

// Status / Messages
loading: "Se încarcă..."
error: "Eroare"
success: "Succes"
warning: "Avertisment"

// Placeholders
emailPlaceholder: "exemplu@email.com"
passwordPlaceholder: "Introduceți parola"

// Features
startSleep: "Începe somnul"
endSleep: "Sfârşit somn"
addRecord: "Adaugă înregistrare"
deleteRecord: "Șterge înregistrare"
```

---

## Comenzi Utile

```bash
# Compilare
npm run build

# Verificare erori TypeScript
npm run lint

# Rulare dev server
npm start

# Cautare rapidă în workspace
# Ctrl+Shift+F (VS Code) și cauta pattern-uri
```

---

## Fișiere Principale de Traducere

```
src/assets/i18n/
├── ro.json     (Română - versiunea principală)
├── en.json     (Engleză)
└── it.json     (Italiană)
```

**Structura JSON:**
```json
{
  "section1": {
    "key1": "valoare",
    "key2": "valoare",
    "subsection": {
      "nestedKey": "valoare"
    }
  },
  "section2": { ... }
}
```

---

## Checklist pentru Fiecare Componentă

- [ ] Identific toate stringurile hardcodate în template
- [ ] Creez chei descriptive și semantice
- [ ] Înlocuiesc textele în template cu `| translate` pipe
- [ ] Adaug chei în ro.json cu traduceri în **LIMBA ROMÂNĂ**
- [ ] Adaug aceleași chei în en.json cu traduceri în **ENGLEZĂ**
- [ ] Adaug aceleași chei în it.json cu traduceri în **ITALIANĂ**
- [ ] Verific că JSON-ul este valid (fără virgule lipsă)
- [ ] Compil proiectul și verific erorile
- [ ] Verific că nu mai sunt stringuri hardcodate cu regex patterns

---

## Exemplu Complet: Componenta Sleeping

### 1. Template Original (❌ GREȘIT)
```html
<div class="container">
  <h1>Somnul copilului</h1>
  <button (click)="startSleep()">Începe somnul</button>
  <button (click)="endSleep()">Sfârşit somn</button>
  <input placeholder="Introdu note despre somn">
  <div [title]="'Durata totală a somnului'">Durată: {{ duration }}</div>
</div>
```

### 2. Template Tradus (✅ CORECT)
```html
<div class="container">
  <h1>{{ 'sleeping.title' | translate }}</h1>
  <button (click)="startSleep()">{{ 'sleeping.startSleep' | translate }}</button>
  <button (click)="endSleep()">{{ 'sleeping.endSleep' | translate }}</button>
  <input [placeholder]="'sleeping.notesPlaceholder' | translate">
  <div [title]="'sleeping.durationTitle' | translate">{{ 'sleeping.duration' | translate }}: {{ duration }}</div>
</div>
```

### 3. Chei în ro.json
```json
{
  "sleeping": {
    "title": "Somnul copilului",
    "startSleep": "Începe somnul",
    "endSleep": "Sfârşit somn",
    "notesPlaceholder": "Introdu note despre somn",
    "durationTitle": "Durata totală a somnului",
    "duration": "Durată"
  }
}
```

### 4. Chei în en.json
```json
{
  "sleeping": {
    "title": "Child's Sleep",
    "startSleep": "Start Sleep",
    "endSleep": "End Sleep",
    "notesPlaceholder": "Enter sleep notes",
    "durationTitle": "Total sleep duration",
    "duration": "Duration"
  }
}
```

### 5. Chei în it.json
```json
{
  "sleeping": {
    "title": "Sonno del bambino",
    "startSleep": "Inizia il sonno",
    "endSleep": "Fine del sonno",
    "notesPlaceholder": "Inserisci note sul sonno",
    "durationTitle": "Durata totale del sonno",
    "duration": "Durata"
  }
}
```

---

## Secțiuni Recomandate pentru Componentele Rămase

| Componenta | Secțiune Recomandată | Exemple Chei |
|-----------|----------------------|--------------|
| sleeping | `sleeping` | startSleep, endSleep, duration |
| teething | `teething` | startTeething, symptom, relief |
| meds | `meds` | addMedicine, dosage, schedule |
| treatments | `treatments` | addTreatment, doctor, notes |
| measurements | `measurements` | height, weight, date, record |
| timeline | `timeline` | timeline, dateCreated, events |
| settings | `settings` | language, privacy, notifications |
| data-backup | `backup` | syncData, googleDrive, lastSync |
| upgrade | `upgrade` | upgradeToPro, benefits, price |
| modal-layout | `modal` | close, save, cancel |
| chart-view | `chart` | chart, data, export |
| install-modal | `install` | installApp, benefits |
| privacy | `privacy` | privacyPolicy, dataProtection |

---

## Resurse Interne Existente

**Secțiuni cu chei deja traduse:**
- `common.*` - 40+ chei
- `auth.*` - 30+ chei
- `header.*` - 25+ chei
- `landing.*` - 40+ chei
- `app.*` - 20+ chei

**Puteți reutiliza:** save, cancel, loading, delete, edit, add, etc. din `common`

---

## Notă Importantă

După fiecare componenta tradusă:
1. Verifică sintaxa JSON
2. Compilează proiectul
3. Testează pe telefon/browser dacă traducerile se afișează corect
4. Verifica schimbarea limbii (RO/EN/IT) și apare traducerea corespunzătoare

---

**Creat:** 14 Ianuarie 2026
**Status:** În progres - 58 stringuri traduse din ~100+
**Procesor:** Automated i18n Translation Tool
