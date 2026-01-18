# Dark Mode Implementation Reference

## Overview
Acest document descrie pattern-ul folosit pentru implementarea dark mode în aplicație, bazat pe login component.

## 1. TypeScript Component Setup

### Imports necesare:
```typescript
import { Renderer2, DOCUMENT } from '@angular/core';
```

### Proprietăți:
```typescript
private renderer = inject(Renderer2);
private document = inject(DOCUMENT);
isDarkMode = false;
```

### Constructor - Încărcare preferință:
```typescript
constructor() {
  const savedDarkMode = localStorage.getItem('darkMode');
  this.isDarkMode = savedDarkMode === 'true';
  console.log('Dark mode on init:', this.isDarkMode, 'localStorage value:', savedDarkMode);
  this.applyDarkMode();
}
```

### Toggle Method:
```typescript
toggleDarkMode() {
  this.isDarkMode = !this.isDarkMode;
  localStorage.setItem('darkMode', this.isDarkMode.toString());
  this.applyDarkMode();
  console.log('Dark mode toggled:', this.isDarkMode);
}
```

### Apply Dark Mode Method:
```typescript
private applyDarkMode() {
  const htmlElement = this.document.documentElement;
  if (this.isDarkMode) {
    this.renderer.addClass(htmlElement, 'dark');
    this.renderer.setAttribute(htmlElement, 'data-theme', 'dark');
    console.log('Dark mode applied - HTML classes:', htmlElement.className);
  } else {
    this.renderer.removeClass(htmlElement, 'dark');
    this.renderer.setAttribute(htmlElement, 'data-theme', 'light');
    console.log('Dark mode removed - HTML classes:', htmlElement.className);
  }
}
```

## 2. HTML Template Pattern

### Toggle Button (optional - doar pe anumite pagini):
```html
<button 
  (click)="toggleDarkMode()" 
  class="fixed top-4 right-4 z-50 p-3 rounded-full bg-white dark:bg-slate-800 shadow-lg hover:shadow-xl transition-all duration-300 border border-slate-200 dark:border-slate-700"
  [attr.aria-label]="isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'">
  <span class="text-2xl">{{ isDarkMode ? '☀️' : '🌙' }}</span>
</button>
```

### Container cu ngClass (RECOMANDAT):
```html
<div [ngClass]="isDarkMode ? 'container-dark' : 'container-light'" class="...alte-clase...">
  <!-- content -->
</div>
```

### Exemplu complet container:
```html
<div [ngClass]="isDarkMode ? 'login-container-dark' : 'login-container-light'" 
     class="w-full max-w-md rounded-3xl shadow-2xl overflow-hidden transition-colors duration-300">
  <!-- content -->
</div>
```

## 3. CSS Pattern

### ⚠️ IMPORTANT: NU folosi @apply
CSS-ul trebuie să fie pur, fără directive Tailwind `@apply`

### Pattern pentru containere:
```css
/* Light mode */
.container-light {
  background-color: #ffffff;
  border: 1px solid #f1f5f9;
}

/* Dark mode */
.container-dark {
  background-color: #1e293b;
  border: 1px solid #334155;
}

/* Dacă view encapsulation blochează clasa .dark, folosește host-context */
:host-context(.dark) .container-dark-target {
  background-color: #1e293b;
  border-color: #334155;
}

/* Exemplu pentru carduri meds */
:host-context(.dark) .medicine-card {
  background: #1e293b;
  border-color: rgba(59, 130, 246, 0.3);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.4);
}
```

### Pattern pentru headers/sections:
```css
.header-light {
  background-image: linear-gradient(135deg, #4DA7E8, #5BC492);
}

.header-dark {
  background-image: linear-gradient(135deg, #3B82C0, #4AA380);
}
```

### Pattern pentru form inputs:
```css
.input {
  width: 100%;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background-color: white;
  color: #0f172a;
  transition: all 0.2s;
}

.input:focus {
  outline: none;
  box-shadow: 0 0 0 2px #3b82f6;
  border-color: transparent;
}

html.dark .input {
  border-color: #475569;
  background-color: #334155;
  color: #f1f5f9;
}

html.dark .input:focus {
  box-shadow: 0 0 0 2px #60a5fa;
}
```

### Pattern pentru labels:
```css
.form-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 700;
  color: #334155;
  margin-bottom: 0.5rem;
  transition: color 0.2s;
}

html.dark .form-label {
  color: #cbd5e1;
}
```

### Pattern pentru form inputs (textarea, select):
```css
/* Light mode inputs */
.form-input-light {
  background-color: #ffffff;
  color: #0f172a;
  border-color: #e2e8f0;
}

.form-input-light:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* Dark mode inputs */
.form-input-dark {
  background-color: #334155;
  color: #f1f5f9;
  border-color: #475569;
}

.form-input-dark:focus {
  border-color: #60a5fa;
  box-shadow: 0 0 0 3px rgba(96, 165, 250, 0.1);
}

/* Light mode select */
.form-select-light {
  background-color: #ffffff;
  color: #0f172a;
  border-color: #e2e8f0;
}

.form-select-light:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* Dark mode select */
.form-select-dark {
  background-color: #334155;
  color: #f1f5f9;
  border-color: #475569;
}

.form-select-dark:focus {
  border-color: #60a5fa;
  box-shadow: 0 0 0 3px rgba(96, 165, 250, 0.1);
}

.form-select-dark option {
  background-color: #334155;
  color: #f1f5f9;
}
```

### HTML pentru form inputs cu ngClass:
```html
<!-- Input light/dark -->
<input type="text"
       [ngClass]="isDarkMode ? 'form-input-dark' : 'form-input-light'"
       class="w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg transition-all duration-200">

<!-- Select light/dark -->
<select [ngClass]="isDarkMode ? 'form-select-dark' : 'form-select-light'"
        class="w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg transition-all duration-200">
  <option value="val1">Option 1</option>
  <option value="val2">Option 2</option>
</select>

<!-- Textarea light/dark -->
<textarea [ngClass]="isDarkMode ? 'form-input-dark' : 'form-input-light'"
          class="w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold resize-none transition-all duration-200"></textarea>

<!-- Labels light/dark -->
<label [ngClass]="isDarkMode ? 'text-slate-400' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2 transition-colors duration-300">
  Label Text
</label>
```


## 4. Color Palette

### Light Mode:
- Background principal: `#ffffff` (white)
- Background secundar: `#f8fafc` (slate-50)
- Border: `#e2e8f0` (slate-200)
- Text primar: `#0f172a` (slate-900)
- Text secundar: `#64748b` (slate-500)

### Dark Mode:
- Background principal: `#1e293b` (slate-800)
- Background secundar: `#0f172a` (slate-900)
- Border: `#334155` (slate-700)
- Text primar: `#f1f5f9` (slate-100)
- Text secundar: `#94a3b8` (slate-400)

### Accents:
- Blue light: `#3b82f6`
- Blue dark: `#60a5fa`
- Success light: `#10b981`
- Success dark: `#34d399`

## 5. Tailwind Config

Asigură-te că `tailwind.config.cjs` are:
```javascript
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
}
```

## 6. Checklist pentru implementare pe o nouă pagină

- [ ] Adaugă imports (Renderer2, DOCUMENT)
- [ ] Adaugă proprietatea `isDarkMode`
- [ ] Inject Renderer2 și DOCUMENT
- [ ] Copiază metodele `toggleDarkMode()` și `applyDarkMode()`
- [ ] Citește preferința din localStorage în constructor
- [ ] Înlocuiește clase Tailwind `dark:` cu `[ngClass]` binding
- [ ] Creează clase CSS separate pentru light/dark (-light, -dark suffix)
- [ ] Evită `@apply` în CSS
- [ ] Adaugă tranziții smooth (transition-colors duration-300)
- [ ] Testează toggle-ul în browser

## 7. Exemplu Files

Vezi implementarea completă în:
- `src/app/components/login/login.component.ts`
- `src/app/components/login/login.html`
- `src/app/components/login/login.css`
