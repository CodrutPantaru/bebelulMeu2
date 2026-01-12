# -*- coding: utf-8 -*-
import json
import os

base_path = r'e:\bebelulMeu\bebelulMeu2\src\assets\data'

# Article 3 - Diversificare
article_3 = {
    "id": 3,
    "title": "Diversificare - Introducerea Alimentelor Solide - Ghid NHS și CDC",
    "slug": "diversificare-introducere-alimente-bebelusi",
    "excerpt": "Ghid complet asupra diversificării. Când să introduci alimente, cum, și care sunt semnele de pregătire. Conform NHS și CDC.",
    "content": """# Diversificare - Introducerea Alimentelor Solide

## Când Să Începi Diversificarea?

### Recomandări Oficiale
- **OMS/CDC:** 6 luni exclusiv alăptare, apoi introducere alimente
- **NHS:** După 6 luni, nu înainte de 4 luni

### Semnele Că Bebelușul E Pregătit (≥6 luni)
✅ Stă singur pe fund cu sprijin minim
✅ Control bun al capului și gâtului
✅ Arată interés pentru mâncare (privește, se întinde)
✅ Își bagă jucării/obiecte în gură
✅ Poate înghiți (nu mai împinge tot afară cu limba)

## Metode de Diversificare

### 1. Piureuri Tradiționale
- Textură netedă → grumăjoasă → mici bucăți
- Control porții mai ușor
- Ideal pentru început

### 2. Baby Led Weaning (BLW)
- Bebelușul mănâncă singur bucăți moi
- Dezvoltă motricitatea fină
- Risc înăbușire dacă nu e pregătit
- Necesită supraveghere constantă

## Ordinea Introducerii Alimentelor

### Săptămâna 1-2: Primul Aliment
**Opțiuni:**
- Piure de cartof dulce/morcov
- Piure de mere/pere
- Orez pentru bebeluși fortificat cu fier

**Frecvență:** 1-2 lingurițe/zi, crește treptat

### Săptămâna 3-4: Al Doilea Aliment
- Adaugă un nou aliment la 3-5 zile
- Observă reacții adverse
- Continuă alăptarea/formula ca principal

### Luna 2-3: Extindere
**Legume:** Dovleac, mazăre, fasole verde, broccoli
**Fructe:** Banană, piersică, prună
**Cereale:** Ovăz, orz (evită grâu inițial)

### Luna 4-6: Proteine
**8-10 luni:**
- Ou (albuș și gălbenuș)
- Carne (pui, vită, porc)
- Pește (evită peștele mare - mercur)
- Iaurt natural (fără zahăr)

### Luna 7-12: Diversitate Completă
- Paste mici
- Brânzeturi moi
- Leguminoase (linte, năut)
- Toate fructele și legumele

## Alimente DE EVITAT <12 Luni

❌ **Miere** - Risc botulism infantil
❌ **Sare** - Rinichi imatur
❌ **Zahăr** - Carii, obezitate
❌ **Lapte de vacă** ca băutură - Deficiență fier (iaurtul e OK)
❌ **Alimente dure întregi** - Nuci, popcorn, morcovi cruzi (risc înăbușire)

## Alergii Alimentare

### Alergeni Majori (Introduc Treptat După 6 Luni)
1. **Ouă** - Gălbenuș apoi albuș
2. **Lapte de vacă** - Iaurt/brânză
3. **Arahide** - Unt de arahide diluat
4. **Pește/Fructe de mare**
5. **Soia**
6. **Grâu**
7. **Nuci** - Măcinate/unt

### Semne de Alergie
🔴 **Imediate (minute-2 ore):** Rash, umflătură buze, vărsătură, dificultate respirație → URGENȚĂ!
🟠 **Întârziate (ore-zile):** Diaree, constipație, eczeme

## Mergi în Aplicație - Track Diversificare

✅ **Funcția Diversificare:**
- Calendar alimente introduse
- Notificări pentru alimente noi
- Tracking reacții adverse
- Rețete simple

---

**Diversificarea e o călătorie, nu o cursă! Fiecare bebeluș e diferit. 💚**

*Surse: NHS, CDC, AAP, OMS*""",
    "category": "Nutriție & Alimentație",
    "readTime": "12 min",
    "publishedDate": "2026-01-06",
    "author": "Dr. Elena Popescu - Nutriționist Pediatric",
    "imageUrl": "/assets/articles/baby-food-intro.jpg",
    "tags": ["diversificare", "alimente solide", "BLW", "alergii alimentare", "nutriție bebeluș", "piureuri", "finger food", "când să încep", "6 luni", "hrănire bebeluș", "alimente bebe", "diversificare sigură", "masticație"],
    "premiumFeature": None,
    "relatedArticles": [6, 8]
}

# Article 4 - Somn
article_4 = {
    "id": 4,
    "title": "Somn Bebeluș - Ghid Complet pentru Rutine și Probleme Comune",
    "slug": "somn-bebelus-rutine-solutii",
    "excerpt": "Ghid detaliat asupra somnului bebelușului. Cât trebuie să doarmă, cum creezi rutine, cum rezolvi probleme de somn.",
    "content": """# Somn Bebeluș - Ghid Complet

## Cât Trebuie Să Doarmă Bebelușul?

### Ore de Somn Recomandate (24h)

| Vârstă | Ore Totale | Noapte | Ziua (Naps) |
|--------|------------|--------|-------------|
| 0-3 luni | 14-17h | 8-10h | 6-7h (3-5 naps) |
| 4-11 luni | 12-15h | 10-12h | 2-4h (2-3 naps) |
| 1-2 ani | 11-14h | 11-12h | 1-3h (1-2 naps) |

## Etape de Somn

### 0-3 Luni: Nefereglat
- **Pattern:** 2-4 ore veghe/somn ciclic
- **Normal:** Treziri frecvente pentru hrănire
- **Somn REM:** 50% (adulți 20%)

### 4-6 Luni: Consolidare
- **Somn nocturn:** 6-8 ore continuu posibil
- **Circadian rhythm:** Se dezvoltă
- **Sleep regression:** Săptămâna 4 luni (trece în 2-4 săptămâni)

### 7-12 Luni: Stabilizare
- **Somn nocturn:** 10-12 ore
- **Naps:** 2/zi (dimineață + după-amiază)
- **Self-soothing:** Învață să adoarmă singur

## Rutină de Somn Eficientă

### Ritual de Culcare (30-45 min)

**17:00-18:00:** Baie caldă (10 min)
**18:00-18:15:** Masaj ușor cu loțiune
**18:15-18:30:** Pijama, scutec curat
**18:30-18:45:** Poveste/Cântec în cameră întunecată
**18:45:** În pat, somn

### Condiții Ideale de Somn

✅ **Temperatură:** 18-21°C
✅ **Întuneric:** Cameră complet întunecată
✅ **Zgomot alb:** Opțional (55-65 dB)
✅ **Siguranță:** Pe spate, fără pături grele
✅ **Aer proaspăt:** Ventilație adecvată

## Probleme Comune de Somn

### Sleep Regression (Regresie Somn)
**Când:** 4, 8-10, 12, 18 luni
**Durată:** 2-6 săptămâni
**Cauze:** Dezvoltare cerebrală, jaloane noi
**Soluție:** Consistență în rutină, răbdare

### Treziri Nocturne
**Cauze:**
- Foame (0-6 luni normal)
- Scutec ud/incomod
- Prea cald/frig
- Colici/disconfort
- Anxietate separare (8-10 luni)

**Soluții:**
- Verifică nevoi de bază
- Nu interacționa excesiv noaptea
- Lasă 2-3 min să se auto-consoleze
- Consistență

## Mergi în Aplicație - Track Somn

✅ **Track somn pe noapte:**
- Ora culcare și trezire
- Treziri în noapte
- Calitatea generală

✅ **Track naps:**
- Oră și durată
- Trend pe săptămână

✅ **Corelație:**
- Somn cu colici/hrănire
- Identifică pattern-uri

---

**Somnul e esențial pentru sănătate! 😴**

*Surse: Sleep Foundation, AAP, AASM, CDC*""",
    "category": "Somn & Rutine",
    "readTime": "11 min",
    "publishedDate": "2026-01-06",
    "author": "Dr. Mihai Ionescu - Specialist Somn Pediatric",
    "imageUrl": "/assets/articles/baby-sleep-guide.jpg",
    "tags": ["somn bebeluș", "rutină somn", "ore somn", "treziri nocturne", "sleep training", "culcare", "naps", "sleep regression", "ritm circadian", "când să doarmă", "cosleep", "siguranță somn"],
    "premiumFeature": None,
    "relatedArticles": [5, 1]
}

# Salvare articole
articles = [
    ('article-3.json', article_3),
    ('article-4.json', article_4)
]

for filename, data in articles:
    filepath = os.path.join(base_path, filename)
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'✓ {filename} creat cu succes')

print('\n✅ Articolele 3-4 create!')
