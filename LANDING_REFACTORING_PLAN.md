# Landing Component Refactoring Plan

## Current Size
- **TypeScript**: 2,488 linii
- **HTML**: 1,690 linii
- **Total**: ~4,178 linii

## Problem
Landing component is monolithic - impossible to maintain, test, or understand.

## Proposed Architecture

### 1. Extract Modal Components (Split into separate components)

#### `quick-diaper-modal.component.ts` (~300 linii)
**Responsibilitate**: Quick diaper tracking modal
- Quick diaper form state (type, notes)
- Diaper selection and assignment
- Diapers listing with toggle
- Consume from stock toggle

**Inputs/Outputs**:
```typescript
@Input() childId: string;
@Input() availableDiapers: Diaper[];
@Output() close = new EventEmitter();
@Output() use = new EventEmitter<DiaperusageData>();
```

#### `quick-feeding-modal.component.ts` (~500 linii)
**Responsibilitate**: Quick feeding tracking modal
- Feeding type selection (breastmilk, pumped, formula)
- Breastfeeding timer (left/right/both)
- Pumped milk volume input
- Formula portions selection
- Formula batch selection
- Consume from stock toggle

**Inputs/Outputs**:
```typescript
@Input() childId: string;
@Input() availableFormulas: Formula[];
@Output() close = new EventEmitter();
@Output() feed = new EventEmitter<FeedingData>();
```

#### `diaper-assignment-modal.component.ts` (~120 linii)
**Responsibilitate**: Diaper batch assignment before quick usage
- Diaper batch selection
- No assignment needed flow

**Inputs/Outputs**:
```typescript
@Input() childId: string;
@Input() availableDiapers: Diaper[];
@Output() close = new EventEmitter();
@Output() assign = new EventEmitter<string>(); // diaperId
```

#### `diaper-warning-modal.component.ts` (~80 linii)
**Responsibilitate**: Alert when diapers are running out
- Display warning message
- Buy now action

**Inputs/Outputs**:
```typescript
@Output() close = new EventEmitter();
@Output() buyNow = new EventEmitter();
```

### 2. Extract Sections (Split main layout)

#### `landing-hero.component.ts` (~250 linii)
**Responsibilitate**: Header section with child selector
- Child profile selector (large circle)
- Unselected children horizontal scroll
- Add child button
- Sleep status indicator
- Age display

**Inputs/Outputs**:
```typescript
@Input() selectedChild: WritableSignal<Child | null>;
@Input() children: Child[];
@Input() isChildSleeping: Map<string, boolean>;
@Output() childSelected = new EventEmitter<string>();
@Output() childSleepToggled = new EventEmitter<{childId: string, sleeping: boolean}>();
@Output() addChild = new EventEmitter();
```

#### `landing-activities.component.ts` (~350 linii)
**Responsibilitate**: Recent activities display
- Feeding logs
- Diaper logs
- Sleep logs
- Medicine logs
- Quick action buttons
- Last activity timestamps

**Inputs/Outputs**:
```typescript
@Input() selectedChild: Child;
@Input() activities: Activities;
@Output() refreshData = new EventEmitter();
@Output() openQuickDiaper = new EventEmitter();
@Output() openQuickFeeding = new EventEmitter();
```

#### `landing-tools.component.ts` (~200 linii)
**Responsibilitate**: Tool buttons grid
- Tool buttons list
- Button drag/reorder for editing
- Edit mode toggle
- PRO features access check

**Inputs/Outputs**:
```typescript
@Input() toolButtons: ToolButtonConfig[];
@Input() hasProAccess: boolean;
@Output() buttonClicked = new EventEmitter<string>();
@Output() buttonsReordered = new EventEmitter<ToolButtonConfig[]>();
```

#### `landing-features-section.component.ts` (~150 linii)
**Responsibilitate**: Marketing features section (4 feature boxes)
- Monitoring box
- Sleep box
- Growth charts box
- Security box

#### `landing-benefits-section.component.ts` (~100 linii)
**Responsibilitate**: Why choose section (4 benefits)
- Smart features
- Parent sync
- Offline
- PWA installation

#### `landing-capabilities-section.component.ts` (~100 linii)
**Responsibilitate**: What you can manage (3 capabilities)
- Feeding tracking
- Diaper management
- Vaccination calendar

#### `landing-faq-section.component.ts` (~150 linii)
**Responsibilitate**: FAQ accordion
- FAQ items
- Expandable answers
- Styling for visibility

### 3. Refactored Landing Component (~500 linii)
**Responsibilitate**: Orchestrator component
- Import all sub-components
- Manage overall state
- Route clicks to appropriate modals
- Coordinate data flow

```typescript
// Landing component becomes:
// - Container for all sub-components
// - State management via signals/services
// - Modal coordination
// - Data passing to children
```

## Refactoring Strategy

### Phase 1: Extract Modals (Medium Priority)
1. Create `quick-diaper-modal.component.ts`
2. Create `quick-feeding-modal.component.ts`
3. Create `diaper-assignment-modal.component.ts`
4. Create `diaper-warning-modal.component.ts`
5. Update landing template to use modal components

**Expected impact**: Reduce landing TS to ~1,600 lines, HTML to ~1,100 lines

### Phase 2: Extract Sections (High Priority)
1. Create `landing-hero.component.ts`
2. Create `landing-activities.component.ts`
3. Create `landing-tools.component.ts`
4. Create feature/benefits/capabilities sections
5. Create FAQ section
6. Update landing template

**Expected impact**: Reduce landing TS to ~400 lines, HTML to ~200 lines

### Phase 3: Services Extraction (Low Priority)
- Extract modal orchestration into `landing-modal.service.ts`
- Extract activity fetching into `landing-activity.service.ts`
- Extract tool buttons configuration into separate service

## File Structure After Refactoring

```
src/app/pages/landing/
├── landing.component.ts (400 lines) - MAIN ORCHESTRATOR
├── landing.html (200 lines) - Simple template
├── landing.css
├── modals/
│   ├── quick-diaper-modal.component.ts
│   ├── quick-feeding-modal.component.ts
│   ├── diaper-assignment-modal.component.ts
│   └── diaper-warning-modal.component.ts
├── sections/
│   ├── landing-hero.component.ts
│   ├── landing-activities.component.ts
│   ├── landing-tools.component.ts
│   ├── landing-features-section.component.ts
│   ├── landing-benefits-section.component.ts
│   ├── landing-capabilities-section.component.ts
│   └── landing-faq-section.component.ts
└── services/
    ├── landing-modal.service.ts
    └── landing-activity.service.ts
```

## Benefits

✅ **Maintainability**: Small focused components (100-500 lines each)
✅ **Testability**: Each component can be tested independently
✅ **Reusability**: Modals can be reused in other pages
✅ **Performance**: Each component has clear input/output, easier optimization
✅ **Readability**: Code is organized and easy to understand
✅ **Scalability**: Adding new features won't bloat main component

## Estimated Effort

- **Phase 1 (Modals)**: 2-3 hours
- **Phase 2 (Sections)**: 3-4 hours
- **Phase 3 (Services)**: 1-2 hours
- **Total**: 6-9 hours

## Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Breaking existing functionality | Create components one at a time, test after each |
| Data flow issues | Use signals/services for state management |
| Bundle size increase | Use lazy loading for sections if needed |
| Performance degradation | Profile bundle size after refactoring |

## Next Steps

1. ✅ Create this plan
2. Start Phase 1: Extract modals
3. Run tests after each modal extraction
4. Proceed to Phase 2: Extract sections
5. Final verification and performance check
