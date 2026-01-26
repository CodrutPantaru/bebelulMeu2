# 🏆 Angular Best Practices & Coding Standards
### Bebelul Meu Project

---

## 📋 Table of Contents
1. [Component Architecture](#component-architecture)
2. [Service Layer](#service-layer)
3. [State Management](#state-management)
4. [Performance](#performance)
5. [Code Organization](#code-organization)
6. [Testing](#testing)
7. [Accessibility](#accessibility)

---

## 🧩 Component Architecture

### Smart vs Dumb Components

#### ✅ Smart Components (Container)
```typescript
// Responsibilities: Logic, Services, State
@Component({
  selector: 'app-landing',
  // ...
})
export class LandingComponent {
  private childState = inject(ChildStateService);
  private timer = inject(BreastfeedingTimerService);
  
  // Logic și orchestration
  handleChildSelect(childId: string) {
    this.childState.selectChild(childId);
    this.router.navigate(['/timeline']);
  }
}
```

#### ✅ Dumb Components (Presentational)
```typescript
// Responsibilities: UI only, Input/Output
@Component({
  selector: 'app-child-card',
  // ...
})
export class ChildCardComponent {
  child = input.required<Child>();
  isSelected = input<boolean>(false);
  
  onSelect = output<void>();
  onEdit = output<Event>();
  
  // Doar UI logic, no business logic
}
```

### Component Size Limits

#### 🎯 Targets
- **TypeScript**: Max 300 linii
- **HTML Template**: Max 200 linii
- **Methods**: Max 20 linii
- **Parameters**: Max 4 parametri

#### 📏 When to Split
```typescript
// ❌ BAD - prea mare
@Component({...})
export class MegaComponent { // 1000+ linii
  // Prea multe responsabilități
}

// ✅ GOOD - split în componente mici
@Component({...})
export class ParentComponent { // 150 linii
  // Doar orchestration
}

@Component({...})
export class ChildCardComponent { // 100 linii
  // Doar display
}

@Component({...})
export class StatsComponent { // 80 linii
  // Doar statistics
}
```

---

## 🔧 Service Layer

### Service Responsibilities

#### ✅ Single Responsibility
```typescript
// ❌ BAD - too many responsibilities
class GodService {
  saveChild() { }
  deleteChild() { }
  calculateAge() { }
  sendEmail() { }
  generatePDF() { }
  trackAnalytics() { }
}

// ✅ GOOD - focused services
class ChildService {
  saveChild() { }
  deleteChild() { }
}

class AgeCalculatorService {
  calculateAge() { }
  getAgeInMonths() { }
}

class EmailService {
  sendEmail() { }
}
```

### Service Patterns

#### State Management Service
```typescript
@Injectable({ providedIn: 'root' })
export class ChildStateService {
  // Private mutable state
  private selectedChildId = signal<string | null>(null);
  
  // Public readonly state
  selectedChild = computed(() => {
    const id = this.selectedChildId();
    return this.storage.getChild(id) ?? null;
  });
  
  // Actions
  selectChild(id: string): void {
    this.selectedChildId.set(id);
  }
}
```

#### Business Logic Service
```typescript
@Injectable({ providedIn: 'root' })
export class BreastfeedingTimerService {
  private state = signal<TimerState>({...});
  
  // Public API - actions only
  start(childId: string): void { }
  stop(): void { }
  reset(): void { }
  
  // Public API - computed state
  isActive = computed(() => this.state().isActive);
  elapsed = computed(() => this.state().elapsed);
}
```

---

## 📊 State Management

### Signals Pattern (Angular 17+)

#### ✅ Use Signals for:
- Component state
- Service state
- Computed values
- Cross-component communication

```typescript
// Component state
class MyComponent {
  count = signal(0);
  doubled = computed(() => this.count() * 2);
  
  increment() {
    this.count.update(c => c + 1);
  }
}
```

#### ✅ Computed Signals for Derived State
```typescript
// ✅ GOOD - automatic memoization
isValid = computed(() => {
  return this.name().length > 0 && 
         this.age() > 0;
});

// ❌ BAD - recalculează mereu
get isValid() {
  return this.name().length > 0 && 
         this.age() > 0;
}
```

### Effects Pattern

```typescript
// ✅ GOOD - pentru side effects
constructor() {
  effect(() => {
    const isDark = this.isDarkMode();
    if (isDark) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  });
}
```

---

## ⚡ Performance

### Change Detection

#### OnPush Strategy
```typescript
@Component({
  selector: 'app-child-card',
  changeDetection: ChangeDetectionStrategy.OnPush, // ✅
  // ...
})
export class ChildCardComponent { }
```

### Lazy Loading

```typescript
// routes.ts
export const routes: Routes = [
  {
    path: 'reports',
    loadComponent: () => import('./pages/reports/reports.component')
      .then(m => m.ReportsComponent) // ✅ Lazy loaded
  }
];
```

### trackBy Functions

```typescript
// ✅ GOOD - prevent unnecessary re-renders
@for (child of children(); track child.id) {
  <app-child-card [child]="child" />
}

// ❌ BAD - re-renders toate items
@for (child of children(); track child) {
  <app-child-card [child]="child" />
}
```

### Memoization

```typescript
// ✅ GOOD - computed signal (auto-memoized)
expensiveCalculation = computed(() => {
  return this.largeArray()
    .map(x => x * 2)
    .filter(x => x > 100);
});

// ❌ BAD - recalculează la fiecare access
get expensiveCalculation() {
  return this.largeArray
    .map(x => x * 2)
    .filter(x => x > 100);
}
```

---

## 📁 Code Organization

### File Structure

```
src/app/
├── components/
│   ├── shared/           # Reusable components
│   │   ├── child-card/
│   │   ├── modal-layout/
│   │   └── tool-button/
│   └── header/           # Feature components
├── pages/                # Route components
│   ├── landing/
│   ├── timeline/
│   └── reports/
├── services/             # Business logic
│   ├── storage.service.ts
│   ├── child-state.service.ts
│   └── breastfeeding-timer.service.ts
├── models/               # TypeScript interfaces
│   ├── child.model.ts
│   └── feeding.model.ts
├── utils/                # Helper functions
│   └── date-utils.ts
└── config/               # Configuration
    └── constants.ts
```

### Naming Conventions

```typescript
// Components
child-card.component.ts          // kebab-case
ChildCardComponent               // PascalCase

// Services
breastfeeding-timer.service.ts   // kebab-case
BreastfeedingTimerService        // PascalCase

// Models/Interfaces
child.model.ts                   // kebab-case
Child, ChildState                // PascalCase

// Variables
const selectedChild = ...        // camelCase
const MAX_RETRIES = 3;          // UPPER_SNAKE_CASE (constants)

// Signals
const count = signal(0);        // camelCase
const isActive = signal(false); // camelCase (boolean: is/has prefix)
```

---

## 🧪 Testing

### Unit Tests Structure

```typescript
describe('ChildCardComponent', () => {
  let component: ChildCardComponent;
  let fixture: ComponentFixture<ChildCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChildCardComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ChildCardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display child name', () => {
    fixture.componentRef.setInput('child', {
      id: '1',
      name: 'Test Child',
      birthDate: '2024-01-01',
      sex: 'male'
    });
    fixture.detectChanges();

    const name = fixture.nativeElement.querySelector('h3');
    expect(name.textContent).toBe('Test Child');
  });

  it('should emit onSelect when clicked', () => {
    const selectSpy = jasmine.createSpy('onSelect');
    component.onSelect.subscribe(selectSpy);

    const card = fixture.nativeElement.querySelector('.card');
    card.click();

    expect(selectSpy).toHaveBeenCalled();
  });
});
```

### Service Tests

```typescript
describe('ChildStateService', () => {
  let service: ChildStateService;
  let storage: StorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ChildStateService, StorageService]
    });
    service = TestBed.inject(ChildStateService);
    storage = TestBed.inject(StorageService);
  });

  it('should select child', () => {
    const mockChild = { id: '1', name: 'Test', birthDate: '2024-01-01', sex: 'male' };
    spyOn(storage, 'getChild').and.returnValue(mockChild);

    service.selectChild('1');

    expect(service.selectedChild()).toEqual(mockChild);
  });
});
```

### Coverage Targets

- **Statements**: > 80%
- **Branches**: > 75%
- **Functions**: > 80%
- **Lines**: > 80%

---

## ♿ Accessibility

### ARIA Labels

```html
<!-- ✅ GOOD -->
<button
  aria-label="Delete child"
  (click)="deleteChild()">
  🗑️
</button>

<!-- ❌ BAD -->
<button (click)="deleteChild()">
  🗑️
</button>
```

### Keyboard Navigation

```typescript
@HostListener('keydown', ['$event'])
handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    this.onSelect.emit();
    event.preventDefault();
  }
}
```

### Focus Management

```html
<input
  #nameInput
  type="text"
  autofocus
  [(ngModel)]="name" />
```

---

## 🎨 Code Style

### TypeScript

```typescript
// ✅ GOOD - explicit types
function calculateAge(birthDate: Date): number {
  const now = new Date();
  return now.getFullYear() - birthDate.getFullYear();
}

// ❌ BAD - implicit any
function calculateAge(birthDate) {
  const now = new Date();
  return now.getFullYear() - birthDate.getFullYear();
}
```

### Template

```html
<!-- ✅ GOOD - control flow -->
@if (children().length > 0) {
  @for (child of children(); track child.id) {
    <app-child-card [child]="child" />
  }
} @else {
  <div class="empty-state">No children</div>
}

<!-- ❌ BAD - structural directives (old) -->
<ng-container *ngIf="children().length > 0">
  <app-child-card
    *ngFor="let child of children(); trackBy: trackById"
    [child]="child">
  </app-child-card>
</ng-container>
```

---

## 📝 Documentation

### JSDoc Comments

```typescript
/**
 * Calculează vârsta copilului în format text.
 * 
 * @param child - Obiectul copil
 * @returns String formatat (ex: "2 ani și 3 luni")
 * 
 * @example
 * ```typescript
 * const age = service.getChildAge(child);
 * // Returns: "2 ani și 3 luni"
 * ```
 */
getChildAge(child: Child): string {
  // Implementation
}
```

### Component Documentation

```typescript
/**
 * Card component pentru afișarea unui copil.
 * 
 * Features:
 * - Avatar dinamic bazat pe sex
 * - Statistici inline
 * - Acțiuni quick (edit, delete, sleep)
 * - Dark mode support
 * 
 * @example
 * ```html
 * <app-child-card
 *   [child]="child"
 *   [isSelected]="true"
 *   (onSelect)="handleSelect()">
 * </app-child-card>
 * ```
 */
@Component({...})
export class ChildCardComponent { }
```

---

## 🚫 Common Pitfalls

### ❌ Memory Leaks

```typescript
// ❌ BAD - memory leak
ngOnInit() {
  interval(1000).subscribe(() => {
    this.updateTime();
  });
}

// ✅ GOOD - cleanup
private destroy$ = new Subject<void>();

ngOnInit() {
  interval(1000)
    .pipe(takeUntil(this.destroy$))
    .subscribe(() => this.updateTime());
}

ngOnDestroy() {
  this.destroy$.next();
  this.destroy$.complete();
}
```

### ❌ Magic Numbers

```typescript
// ❌ BAD
if (child.ageInMonths < 6) {
  return 'infant';
}

// ✅ GOOD
const INFANT_AGE_LIMIT_MONTHS = 6;

if (child.ageInMonths < INFANT_AGE_LIMIT_MONTHS) {
  return 'infant';
}
```

### ❌ Deep Nesting

```typescript
// ❌ BAD - deeply nested
if (child) {
  if (child.name) {
    if (child.birthDate) {
      if (isValid(child.birthDate)) {
        return calculateAge(child.birthDate);
      }
    }
  }
}

// ✅ GOOD - early returns
if (!child || !child.name || !child.birthDate) {
  return null;
}

if (!isValid(child.birthDate)) {
  return null;
}

return calculateAge(child.birthDate);
```

---

## 🎯 Code Review Checklist

- [ ] Component < 300 linii
- [ ] Method < 20 linii
- [ ] Single Responsibility
- [ ] No code duplication
- [ ] Proper error handling
- [ ] TypeScript strict mode
- [ ] Accessibility (ARIA, keyboard)
- [ ] Performance (OnPush, trackBy)
- [ ] Unit tests written
- [ ] Documentation added
- [ ] No console.logs
- [ ] No any types
- [ ] Proper naming conventions

---

**Version**: 1.0  
**Last Updated**: Ianuarie 2026  
**Maintained by**: Development Team
