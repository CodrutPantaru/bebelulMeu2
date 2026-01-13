# Bebelul Meu - UI Layout Structure

## LANDING PAGE DASHBOARD LAYOUT

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  HEADER: Bebelul - Tablou de bord                          │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  CHILD PROFILE CARD                                 │   │
│  │  [Avatar] Maria | 2 years 3 months                  │   │
│  │  ┌─────────────────────────────────────────────┐    │   │
│  │  │ Last Update: Feeding 45min ago              │    │   │
│  │  └─────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  QUICK ACTIONS (Daily Critical Tasks)                      │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │ 💤 Somn      │  │ 🧷 Scutec    │  │ 💊 Medicamente│   │
│  │ History: 2h  │  │ Check: OK    │  │ Next: 10:00  │   │
│  │ [Sleep Data] │  │ [Diaper Data]│  │ [Dose Mgmt]  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  INSTRUMENTE COPIL (Child Tools) - REORGANIZED             │
│                                                             │
│  ┏━━━ RUTINĂ ZILNICĂ (Daily Routine - BLUE) ━━━━━━━━━━┓  │
│  ┃                                                     ┃  │
│  ┃  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  ┃  │
│  ┃  │🍼      │  │😴      │  │📅      │  │🥕      │  ┃  │
│  ┃  │Alimenta│  │Somn    │  │Scutece │  │Diversi │  ┃  │
│  ┃  │#3A7BD5 │  │#3A7BD5 │  │#3A7BD5 │  │#3A7BD5 │  ┃  │
│  ┃  └────────┘  └────────┘  └────────┘  └────────┘  ┃  │
│  ┃                                                     ┃  │
│  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  │
│                                                             │
│  ┏━━━ SĂNĂTATE (Health - MINT/EMERALD) ━━━━━━━━━━━━┓     │
│  ┃                                                   ┃     │
│  ┃  ┌────────┐  ┌────────┐  ┌────────┐            ┃     │
│  ┃  │💉      │  │💊      │  │🦷      │            ┃     │
│  ┃  │Vaccinări│  │Tratami │  │Dentiție│            ┃     │
│  ┃  │#10B981 │  │#10B981 │  │#10B981 │            ┃     │
│  ┃  └────────┘  └────────┘  └────────┘            ┃     │
│  ┃                                                   ┃     │
│  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛     │
│                                                             │
│  ┏━━━ EVOLUȚIE (Development - PURPLE) ━━━━━━━━━━━━┓     │
│  ┃                                                   ┃     │
│  ┃  ┌────────┐  ┌────────┐  ┌────────┐            ┃     │
│  ┃  │📊      │  │🧠      │  │📈      │            ┃     │
│  ┃  │Măsurări│  │Dezvol  │  │Rapoarte│            ┃     │
│  ┃  │#8B5CF6 │  │#8B5CF6 │  │#8B5CF6 │            ┃     │
│  ┃  └────────┘  └────────┘  └────────┘            ┃     │
│  ┃                                                   ┃     │
│  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛     │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  FIXED FOOTER (Navigation)                                 │
│  [Medicamente] [Scutece] [Lapte praf]                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## CHILD DRAWER (Opened by tapping child profile or pencil icon)

```
┌─────────────────────────────────────┐
│          DRAG HANDLE                │
├─────────────────────────────────────┤
│                                     │
│  [Avatar]  Maria              ✏️ Edit│
│           Born: 10 Oct 2021         │
│                                     │
├─────────────────────────────────────┤
│              OPȚIUNI                │
├─────────────────────────────────────┤
│                                     │
│  ┌────────┐  ┌────────┐  ┌────────┐│
│  │💉      │  │📊      │  │🍼      ││
│  │Vaccinări│  │Măsurări│  │Alimenta││
│  │  PRO   │  │  PRO   │  │  PRO   ││
│  └────────┘  └────────┘  └────────┘│
│                                     │
│  ┌────────┐  ┌────────┐  ┌────────┐│
│  │🥕      │  │🦷      │  │😴      ││
│  │Diversi │  │Dentiție│  │Somn    ││
│  │  PRO   │  │  PRO   │  │        ││
│  └────────┘  └────────┘  └────────┘│
│                                     │
│  ┌────────┐  ┌────────┐  ┌────────┐│
│  │💊      │  │🧠      │  │📄      ││
│  │Tratami │  │Dezvol  │  │Export  ││
│  │  PRO   │  │  PRO   │  │  PRO   ││
│  └────────┘  └────────┘  └────────┘│
│                                     │
│  ┌─────────────────────────────────┐│
│  │🗑️  Șterge copilul (RED DANGER) ││
│  └─────────────────────────────────┘│
│                                     │
├─────────────────────────────────────┤
│  [▼ Închide opțiuni] [🗑️ Șterge]    │
│                                     │
└─────────────────────────────────────┘
```

## COLOR SCHEME APPLIED

### Primary Colors
| Element | Color | Purpose |
|---------|-------|---------|
| Daily Routine (Rutină Zilnică) | #3A7BD5 (Blue) | Primary brand color |
| Health (Sănătate) | #10B981 (Emerald) | Accent for medical/health |
| Development (Evoluție) | #8B5CF6 (Purple) | Accent for growth tracking |

### Supporting Colors
| Element | Color | Usage |
|---------|-------|-------|
| Background | #F8FAFC (Slate-50) | Light, clean background |
| Cards | White | Primary content containers |
| Text Primary | #1E293B (Slate-900) | Main text |
| Text Secondary | #64748B (Slate-500) | Category labels, descriptions |
| Borders | Slate-200 | Card borders, dividers |
| Danger (Delete) | #DC2626 (Red-600) | Critical actions, warnings |

## RESPONSIVE DESIGN

### Desktop (≥1024px)
- 3 columns per category
- Full section width display
- Horizontal drawer
- Full quick actions display

### Tablet (768px - 1024px)
- 3 columns maintained
- Adjusted font sizes
- Drawer width 60%

### Mobile (< 768px)
- 3 columns maintained
- Compact spacing
- Full-screen drawer
- Touch-optimized padding (44px+ minimum)

## SPACING STANDARDS

```
Section Top:        mb-12  (48px)
Category Groups:    mb-8   (32px)
Category Header:    mb-3   (12px)
Button Grid Gap:    gap-2  (8px)
Button Padding:     16px   (vertical) × 12px (horizontal)
Card Border Radius: rounded-2xl (16px)
```

## INTERACTION PATTERNS

### Button Hover
```
Normal State:
├─ Background: White
├─ Border: Slate-200
└─ Shadow: Minimal (0 1px 3px)

Hover State:
├─ Background: Category Color at 4% opacity
├─ Border: Category Primary Color
├─ Shadow: Elevated (0 4px 12px)
└─ Transform: translateY(-2px)

Active State:
├─ Background: Category Color at 8% opacity
├─ Scale: Default (1:1, no scale)
└─ Transform: None
```

## ACCESSIBILITY CHECKLIST

- ✅ Touch targets: 44px minimum (buttons are 56px)
- ✅ Color contrast: WCAG AA (4.5:1 ratio)
- ✅ Text alternatives: Icon titles visible
- ✅ Keyboard navigation: Standard button navigation
- ✅ Focus states: Inherited from Angular components
- ✅ Semantic HTML: Proper button elements used
- ✅ ARIA labels: Button titles descriptive

## PERFORMANCE METRICS

- Page Load Time: < 2s (no change)
- First Contentful Paint: < 1s (no change)
- Bundle Size: No increase
- Runtime Performance: No impact
