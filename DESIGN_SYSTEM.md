# Design System - Tema Elegantă Bebelul Meu

## Prezentare Generală

Aplicația a fost redesignată cu o estetică minimalista și elegantă, eliminând haosul vizual al celor 11 culori diferite. Noua paletă folosește doar **2 culori principale** și combinații neutre gri-alb.

**Data implementării:** ianuarie 2026  
**Componente refactorizate:** Landing Page, Timeline (Vaccinări), Header, Tool Buttons

---

## 📊 Paleta de Culori

### Culori Principale
| Nume | Cod HEX | Utilizare | Exemple Tailwind |
|------|---------|-----------|-----------------|
| **Albastru Royal (Primar)** | `#3A7BD5` | Iconițe, butoane primare, accente | `text-[#3A7BD5]`, `bg-[#3A7BD5]`, `border-[#3A7BD5]` |
| **Mentă (Accent)** | `#70E1B5` | Accent pozitiv (Diversificare, Scutece) | `text-emerald-500`, `bg-emerald-100` |

### Culori Neutre
| Componentă | Cod HEX | Utilizare | Clase |
|-----------|---------|-----------|-------|
| **Fundal Pagină** | `#F8FAFC` | Background-ul tuturor paginilor | `bg-[#F8FAFC]` |
| **Card Alb** | `#FFFFFF` | Carduri, containere principale | `bg-white` |
| **Bordură Ușoară** | `#E2E8F0` / `#CBD5E1` | Separații subtile | `border-slate-200`, `border-slate-300` |
| **Text Princ.** | `#0F172A` / `#1E293B` | Titluri | `text-slate-800`, `text-slate-900` |
| **Text Secundar** | `#475569` / `#64748B` | Descrieri, text normal | `text-slate-600`, `text-slate-700` |
| **Text Terniar** | `#94A3B8` | Placeholder, text mic | `text-slate-400`, `text-slate-500` |

---

## 🎨 Principii de Design

### 1. **Carduri Albe - Nu Gradient**
Toate cardurile sunt **albe cu bordură și umbră fină**, nu gradient colorat.

```html
<!-- ❌ VECHI (Gradient) -->
<div class="bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">

<!-- ✅ NOU (Card Alb) -->
<div class="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all">
```

### 2. **Hover Effects - Albastru Ușor**
Hover-ul nu schimbă radical culoarea, ci aplică o **nuanță albastră foarte deschisă**.

```css
/* Butoane și carduri */
.bg-white:hover {
  background: rgba(58, 123, 213, 0.04);  /* Albastru extrem de ușor */
  border-color: rgba(58, 123, 213, 0.3);  /* Bordură albastră */
  box-shadow: 0 4px 12px rgba(58, 123, 213, 0.12);
}
```

### 3. **Font-Weight - Nu Bold Negru**
- Titluri mari: `font-bold` (600)
- Titluri mici: `font-semibold` (500)
- ❌ **NU** `font-black` (900) - arată agresiv

```html
<!-- ❌ VECHI -->
<span class="font-black uppercase">TEXT</span>

<!-- ✅ NOU -->
<span class="font-bold uppercase">TEXT</span>
```

### 4. **Paletă Limitată - 2 Culori**
Doar albastru și mentă. Alte culori sunt folosite **DOAR** pentru:
- Stări de pericol/succes (roșu pentru delete, verde pentru completat)
- Alerte (orange pentru urgent, dar minim)

```html
<!-- Butoane instrumente -->
<button class="bg-white border-[#3A7BD5] text-[#3A7BD5]">Albastru</button>

<!-- Butoane speciale (diversificare, scutece) -->
<button class="bg-white border-emerald-500 text-emerald-500">Mentă</button>

<!-- Stări - EXCEPȚIE -->
<div class="bg-red-50 text-red-600">Șterge (roșu)</div>
<div class="bg-green-100 text-green-600">Completat (verde)</div>
```

### 5. **Shaduri Fine - Nu Dramatice**
```css
/* ❌ VECHI - Umbra mare */
shadow-xl shadow-blue-400/40

/* ✅ NOU - Umbra fină */
shadow-sm         /* 0 1px 2px rgba(0,0,0,0.05) */
hover:shadow-md   /* 0 4px 6px rgba(0,0,0,0.1) */
```

---

## 🔧 Componente Refactorizate

### 1. **Tool Button Component** ✅
**Fișier:** `src/app/components/shared/tool-button/tool-button.component.ts`

#### Schimbări:
- Interface: 11 culori → 2 culori (`'blue' | 'mint'`)
- Stiluri: Gradient → Card alb cu bordură
- Icons: 50+ linii de color mapping → 3 linii ternary

```typescript
// ✅ NOU
export interface ToolButtonConfig {
  id: string;
  title: string;
  icon: string;
  color: 'blue' | 'mint';  // ← Doar 2 opțiuni
  isPro: boolean;
  action: () => void;
}

// Icon Color
getIconColorClass(): string {
  return this.config.color === 'mint' ? 'text-emerald-500' : 'text-[#3A7BD5]';
}
```

#### CSS:
```css
.drawer-action {
  background: white;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  padding: 16px 12px;
  font-weight: 600;  /* ← Nu 900 */
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.drawer-action:hover {
  background: rgba(58, 123, 213, 0.04);  /* Albastru ușor */
  border-color: rgba(58, 123, 213, 0.3);
  box-shadow: 0 4px 12px rgba(58, 123, 213, 0.12);
}
```

### 2. **Landing Page** ✅
**Fișier:** `src/app/components/landing/landing.component.html`

#### Schimbări Button Colors:
```typescript
// ❌ VECHI: 11 culori diferite
color: 'purple'    // Măsurători
color: 'emerald'   // Alimentație
color: 'amber'     // Diversificare
color: 'teal'      // Teething
color: 'yellow'    // Sleep

// ✅ NOU: 2 culori
color: 'blue'      // Masuratori, Alimentatie, Teething, Sleep, etc.
color: 'mint'      // Diversificare, Scutece (Diapers)
```

#### Acțiuni Rapide (Quick Actions):
```html
<!-- ❌ VECHI: Gradient colorat -->
<button class="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-white">Sleep</button>
<button class="bg-gradient-to-r from-green-500 to-emerald-600 text-emerald-800">Diapers</button>

<!-- ✅ NOU: Card alb cu accent albastru -->
<button class="bg-white border-slate-200 hover:border-[#3A7BD5]">
  <span class="text-[#3A7BD5]">🔔</span>
  <span class="text-slate-700">Sleep Tracking</span>
</button>
```

### 3. **Timeline (Vaccinări)** ✅
**Fișier:** `src/app/components/timeline/timeline.component.html`

#### Schimbări:
- Eliminat: Timeline line (linear gradient), colored dots, complex animation
- Adăugat: Simple card list, clean filters, blue accents

```html
<!-- ❌ VECHI: Complex timeline cu linie și dots colorate -->
<div class="absolute left-11 top-2 bottom-4 w-1 bg-gradient-to-b from-blue-200 via-purple-200 to-transparent"></div>
<div class="bg-gradient-to-br from-orange-50 via-orange-100/30 to-red-50 border-orange-200">

<!-- ✅ NOU: Carduri albe simple cu icoane mici -->
<div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md">
  <div class="w-12 h-12 rounded-xl flex items-center justify-center text-[#3A7BD5]">📅</div>
</div>
```

#### Filter Tabs:
```html
<!-- ❌ VECHI: Gradient negru inactiv, gradient color activ -->
<button class="bg-gradient-to-r from-slate-800 to-slate-900 text-white">active</button>

<!-- ✅ NOU: Albastru solid activ, alb inactiv -->
<button [class]="'bg-[#3A7BD5] text-white' if active else 'bg-white text-slate-600 border border-slate-200'">
  toate
</button>
```

### 4. **Header** ✅
**Fișier:** `src/app/components/header/header.html`

#### Schimbări:
```html
<!-- ❌ VECHI: Gradient panoply -->
<header class="bg-white/95 backdrop-blur-xl shadow-lg">
<div class="avatar w-10 h-10 bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 shadow-lg shadow-blue-400/40">

<!-- ✅ NOU: Fundal clar, culori simple -->
<header class="bg-gradient-to-r from-blue-50 to-slate-50 backdrop-blur-xl shadow-sm border-b border-blue-100">
<div class="avatar w-10 h-10 bg-[#3A7BD5] text-white shadow-md">
```

---

## 📝 Cum să Aplici la Alte Componente

### Template pentru Componentă Nouă

```html
<!-- Header -->
<app-header
  [showBack]="true"
  title="Component Title"
  icon="📌">
</app-header>

<!-- Main Content -->
<div class="min-h-screen bg-[#F8FAFC] pb-32">
  
  <!-- Section cu Card -->
  <section class="px-4 pt-6 mb-6">
    <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <h2 class="font-bold text-slate-800">Titlu</h2>
      <p class="text-sm text-slate-600 mt-2">Descriere</p>
    </div>
  </section>

  <!-- Lista -->
  <main class="px-4 pb-20">
    <div class="space-y-3">
      @for (item of items(); track item.id) {
        <div class="bg-white rounded-xi border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all">
          <!-- Conținut -->
        </div>
      }
    </div>
  </main>

  <!-- Footer -->
  <app-page-footer 
    backRoute="/" 
    addLabel="+ Adaugă"
    [buttonColor]="'blue'">
  </app-page-footer>
</div>
```

### Classe Frecvent Folosite

```html
<!-- Background-uri -->
<div class="bg-[#F8FAFC]">Page background</div>
<div class="bg-white">Card</div>
<div class="bg-blue-50">Section highlight</div>

<!-- Borduri -->
<div class="border border-slate-200">Light border</div>
<div class="border border-[#3A7BD5]">Primary accent</div>
<div class="border-2 border-[#3A7BD5]">Thick primary</div>

<!-- Text -->
<h1 class="text-2xl font-bold text-slate-800">Titlu mare</h1>
<h2 class="text-lg font-bold text-slate-800">Titlu mediu</h2>
<p class="text-sm text-slate-600">Text normal</p>
<p class="text-xs text-slate-500">Text mic</p>

<!-- Butoane -->
<button class="px-4 py-2 bg-[#3A7BD5] text-white rounded-lg font-bold">Primary</button>
<button class="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg font-bold hover:border-[#3A7BD5]">Secondary</button>

<!-- Hover Effects -->
<div class="hover:bg-blue-50 hover:border-[#3A7BD5] hover:shadow-md transition-all">Hover Card</div>

<!-- Icons -->
<span class="text-[#3A7BD5]">🔔</span>  <!-- Albastru -->
<span class="text-emerald-500">✓</span>  <!-- Mentă -->
<span class="text-red-600">🗑️</span>    <!-- Roșu (exception) -->
```

### Anti-Pattern-uri ❌

```html
<!-- ❌ NU folosi gradient-uri pentru carduri -->
<div class="bg-gradient-to-br from-blue-100 to-blue-50">

<!-- ❌ NU folosi font-black (900) -->
<span class="font-black">Text</span>

<!-- ❌ NU folosi shaduri dramatice -->
<div class="shadow-2xl shadow-blue-400/50">

<!-- ❌ NU folosi 3+ culori în aceeași componentă -->
<div class="bg-purple-500 border-pink-300 text-orange-600">

<!-- ❌ NU folosi culori foarte saturate -->
<div class="bg-red-500">  <!-- Folosi bg-red-50/border-red-600 pt state-uri -->

<!-- ❌ NU ignora spacing -->
<div class="p-2">  <!-- Folosi p-4 minimum pentru carduri -->
```

---

## 🎯 Checklist pentru Componentă Nouă

- [ ] Background pagină: `bg-[#F8FAFC]`
- [ ] Carduri: `bg-white border border-slate-200 rounded-xl shadow-sm`
- [ ] Titluri: `font-bold text-slate-800` (NU `font-black`)
- [ ] Text secundar: `text-slate-600` sau `text-slate-500`
- [ ] Butoane primare: `bg-[#3A7BD5] text-white`
- [ ] Butoane secundare: `bg-white border border-slate-200 text-slate-700`
- [ ] Icoane primare: `text-[#3A7BD5]`
- [ ] Icoane accent: `text-emerald-500`
- [ ] Hover: `hover:shadow-md hover:border-[#3A7BD5] transition-all`
- [ ] NU sunt gradiente random
- [ ] NU sunt 3+ culori pe pagină
- [ ] Spacing: p-4+ pentru carduri, gap-3 pentru liste

---

## 🔄 Migrație Progresivă

### Prioritate Înaltă (Impact mare)
1. ✅ **Tool Buttons** - Landing Page
2. ✅ **Header** - Global
3. ✅ **Timeline** - Vaccinări
4. ⏳ **Feeding Component** - Alimentație
5. ⏳ **Measurements Component** - Măsurători

### Prioritate Medie
6. ⏳ **Diversificare**
7. ⏳ **Sleep Tracking**
8. ⏳ **Teething**
9. ⏳ **Development**

### Prioritate Joasă
10. ⏳ **Treatments**
11. ⏳ **Diapers**
12. ⏳ **Settings**
13. ⏳ **Reports**

---

## 📚 Referințe File

### Componente Migrate ✅
| Componentă | Fișier | Status |
|-----------|--------|--------|
| Tool Button | `src/app/components/shared/tool-button/` | ✅ Complete |
| Landing Page | `src/app/components/landing/` | ✅ Complete |
| Timeline | `src/app/components/timeline/` | ✅ Complete |
| Header | `src/app/components/header/` | ✅ Complete |
| Landing CSS | `src/app/components/landing/landing.css` | ✅ Refined |

### Fișiere de Configurat ⏳
| Componentă | Fișier | Status |
|-----------|--------|--------|
| Feeding | `src/app/components/feeding/` | ⏳ Pending |
| Measurements | `src/app/components/measurements/` | ⏳ Pending |
| Diversificare | `src/app/components/diversificare/` | ⏳ Pending |
| Sleeping | `src/app/components/sleeping/` | ⏳ Pending |
| Teething | `src/app/components/teething/` | ⏳ Pending |
| Development | `src/app/components/development/` | ⏳ Pending |
| Treatments | `src/app/components/treatments/` | ⏳ Pending |
| Diapers | `src/app/components/diapers/` | ⏳ Pending |

---

## 💡 Exemple Concrete

### Exemplu 1: Card Normal
```html
<div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all cursor-pointer">
  <div class="flex gap-4 items-start">
    <span class="text-3xl">📊</span>
    <div class="flex-1">
      <h3 class="font-bold text-slate-800">Titlu Card</h3>
      <p class="text-sm text-slate-600 mt-2">Descriere scurtă</p>
    </div>
  </div>
</div>
```

### Exemplu 2: Button grup (Like Filter Tabs)
```html
<nav class="flex gap-2">
  @for (filter of ['toate', 'active', 'complete']; track filter) {
    <button (click)="setFilter(filter)"
            [class]="filter === currentFilter ? 'bg-[#3A7BD5] text-white' : 'bg-white text-slate-600 border border-slate-200'"
            class="flex-1 py-2 px-4 rounded-lg font-bold text-sm transition-all">
      {{ filter }}
    </button>
  }
</nav>
```

### Exemplu 3: Modal/Popup
```html
@if (isOpen) {
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm">
    <div class="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-2xl">
      <h2 class="text-xl font-bold text-slate-800 mb-4">Dialog Titlu</h2>
      
      <div class="space-y-4">
        <!-- Conținut -->
      </div>

      <button class="w-full mt-6 py-3 bg-[#3A7BD5] text-white rounded-xl font-bold transition-all active:scale-95">
        Salvează
      </button>
    </div>
  </div>
}
```

---

## 🚀 Cum să Implementezi

1. **Citește secțiunea "Principii de Design"** - Înțelege filozofia
2. **Copiază Template-ul** - Folosește structura de bază
3. **Înlocuiește Culorile** - S-a schimbat din 11 în 2 culori
4. **Elimină Gradiente** - Card alb cu bordură
5. **Testează Hover** - Trebuie subtle, nu dramatic
6. **Verifi Spacing** - `p-4`, `gap-3`, `mb-6`
7. **Aprobă cu Design System** - Verifică dacă urmeaza reguli

---

## ⚠️ Note Importante

- **Font-weight**: Folosește `font-bold` (600) pentru majoritate, `font-semibold` (500) pentru detalii mici
- **Culori**: **Doar albastru + mentă**. Roșu/verde sunt excepții pentru stări
- **Spacing**: Minimum `p-4` pentru carduri, `gap-3` pentru gap-uri
- **Border-radius**: `rounded-lg` (8px) pentru mici, `rounded-xl` (12px) pentru carduri
- **Shaduri**: `shadow-sm` (default), `hover:shadow-md` (hover)
- **Animații**: `transition-all` pentru orice schimbare

---

**Versiune:** 1.0  
**Data:** Ianuarie 2026  
**Responsabil:** Refactoring Design System  
**Ultima actualizare:** Timeline Component Completed
