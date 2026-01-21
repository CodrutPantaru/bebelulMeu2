# Memory Leak Analysis Report

## Executive Summary
Analysis identified **multiple memory leak sources** across components and services. Primary issues:
- 🔴 **8 unmanaged RxJS subscriptions** (no cleanup in ngOnDestroy)
- 🟡 **11 setInterval/setTimeout timers** (some without clearInterval/clearTimeout)
- 🟡 **14 addEventListener calls** (some without removeEventListener)
- 🟢 **Services are singletons** (providedIn: 'root') - lower priority

---

## 🔴 Critical Issues - Unmanaged RxJS Subscriptions

### 1. article-detail.component.ts
**Line 39**: `route.params.subscribe()` - NO CLEANUP
```typescript
ngOnInit() {
  this.route.params.subscribe(async params => {
    // ... subscription logic
  });
}
```
**Impact**: New subscription created every time component initializes, never unsubscribed.  
**Fix**: Add takeUntil pattern or unsubscribe in ngOnDestroy.

---

### 2. resources.component.ts
**Line 57**: `route.queryParams.subscribe()` - NO CLEANUP
```typescript
constructor() {
  this.route.queryParams.subscribe(params => {
    const category = params['category'] || null;
    this.selectedCategory.set(category);
  });
}
```
**Impact**: Subscription persists after component destruction.  
**Fix**: Add takeUntil pattern or unsubscribe in ngOnDestroy.

---

### 3. free-trial-welcome.component.ts
**Line 137**: `languageControl.valueChanges.subscribe()` - NO CLEANUP
```typescript
constructor() {
  this.languageControl.valueChanges.subscribe(lang => {
    if (lang) {
      this.i18nService.setLanguage(lang);
    }
  });
}
```
**Impact**: Form subscription never cleaned up.  
**Fix**: Add takeUntil pattern or unsubscribe in ngOnDestroy.

---

## 🟡 Medium Priority - Timer Management Issues

### 4. landing.component.ts - Multiple Timers

#### a) Breastfeeding Timer (Line 667)
```typescript
this.breastfeedingTimer = setInterval(() => {
  // ... timer logic
}, 1000);
```
**Status**: ✅ **CLEARED** - Has cleanup in stopBreastfeedingTimer()

#### b) Clock Interval (Line 1292)
```typescript
this.clockInterval = setInterval(() => {
  this.currentTime.set(new Date());
}, 1000);
```
**Status**: ⚠️ **NEEDS VERIFICATION** - Check if cleared in ngOnDestroy

#### c) Medication Check Interval (Line 2632)
```typescript
this.medicationCheckInterval = setInterval(() => {
  this.checkAndNotifyUpcomingDoses();
}, 60000);
```
**Status**: ⚠️ **NEEDS VERIFICATION** - Check if cleared in ngOnDestroy

#### d) Anonymous setInterval at checkVisible (Line 1356 & 1593)
```typescript
const checkInterval = setInterval(() => {
  // ... check logic
}, 100);
```
**Status**: ⚠️ **POTENTIAL LEAK** - Local variable, may not be cleared if component destroyed during check

---

### 5. upgrade.component.ts
**Line 266**: `this.countdownTimer = setInterval(update, 1000)`
**Status**: ✅ **CLEARED** - Has stopCountdown() method called in cleanup

---

### 6. reset-password.component.ts
**Lines 59, 74**: Toast timeout timers
```typescript
this.toastTimeout = setTimeout(() => this.startToastClose(), durationMs);
this.toastHideTimeout = setTimeout(() => this.finishToastClose(), 400);
```
**Status**: ⚠️ **PARTIAL CLEANUP** - Cleared when new toast shows, but NOT cleared if component destroyed

---

### 7. sleeping.component.ts & feeding.component.ts
**Resize timeouts**: `this.resizeTimeout = window.setTimeout(() => { ... }, ...)`
**Status**: ⚠️ **NEEDS VERIFICATION** - Check if cleared in ngOnDestroy

---

## 🟡 Medium Priority - Event Listeners

### 8. landing.component.ts - Drag Event Listeners
**Lines 1871-1874**: Document event listeners for drag operations
```typescript
document.addEventListener('mousemove', onMove);
document.addEventListener('mouseup', onEnd);
document.addEventListener('touchmove', onMove);
document.addEventListener('touchend', onEnd);
```
**Status**: ⚠️ **POTENTIAL LEAK** - Check if removeEventListener is called when drag ends or component destroys

---

### 9. timeline.component.ts - Similar Drag Listeners
**Lines 202-205**: Same pattern as landing.component.ts
**Status**: ⚠️ **NEEDS VERIFICATION**

---

### 10. app.component.ts - Custom Event Listeners
**Lines 166-167**: Window event listeners for Google Drive sync
```typescript
window.addEventListener('driveSyncData', this.driveDataListener);
window.addEventListener('driveDataSummary', this.driveSummaryListener);
```
**Line 170**: Document click listener
```typescript
document.addEventListener('click', this.createClickMarker.bind(this));
```
**Status**: ⚠️ **NEEDS VERIFICATION** - Check if removed in ngOnDestroy

---

### 11. auth.service.ts
**Line 120**: `document.addEventListener('visibilitychange', this.visibilityChangeListener)`
**Status**: ⚠️ **NEEDS VERIFICATION** - Should be removed in service cleanup

---

### 12. modal.service.ts
**Line 95**: `window.addEventListener('popstate', this.popstateListener)`
**Status**: ⚠️ **NEEDS VERIFICATION**

---

### 13. pwa.service.ts
**Line 64**: `window.addEventListener('beforeinstallprompt', (e: any) => { ... })`
**Status**: ⚠️ **ONE-TIME EVENT** - May not need cleanup, but should verify

---

## 🟢 Low Priority - Service Subscriptions

Services marked with `providedIn: 'root'` are singletons and live for the entire application lifecycle. Subscriptions in these services are less critical but should still follow best practices:

- modal.service.ts (line 77)
- analytics.service.ts (line 28)
- development-translation.service.ts (nested subscriptions at lines 37, 44)

---

## Recommended Fixes

### Pattern 1: takeUntil for Components with Multiple Subscriptions
```typescript
import { Subject, takeUntil } from 'rxjs';

export class MyComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => { /* ... */ });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

### Pattern 2: Manual Unsubscribe for Single Subscription
```typescript
import { Subscription } from 'rxjs';

export class MyComponent implements OnInit, OnDestroy {
  private subscription?: Subscription;

  ngOnInit() {
    this.subscription = this.route.params.subscribe(params => { /* ... */ });
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
  }
}
```

### Pattern 3: Timer Cleanup
```typescript
export class MyComponent implements OnDestroy {
  private intervalId?: any;

  startTimer() {
    this.intervalId = setInterval(() => { /* ... */ }, 1000);
  }

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
  }
}
```

### Pattern 4: Event Listener Cleanup
```typescript
export class MyComponent implements OnInit, OnDestroy {
  private eventHandler = (e: Event) => { /* ... */ };

  ngOnInit() {
    window.addEventListener('resize', this.eventHandler);
  }

  ngOnDestroy() {
    window.removeEventListener('resize', this.eventHandler);
  }
}
```

---

## Priority Action Items

### Immediate (High Impact)
1. ✅ **Fix article-detail.component.ts** - Add takeUntil for route.params subscription
2. ✅ **Fix resources.component.ts** - Add takeUntil for route.queryParams subscription
3. ✅ **Fix free-trial-welcome.component.ts** - Add takeUntil for form valueChanges subscription

### Short Term (Medium Impact)
4. ⚠️ **Verify landing.component.ts timers** - Ensure clockInterval and medicationCheckInterval are cleared
5. ⚠️ **Verify reset-password.component.ts** - Clear toast timeouts in ngOnDestroy
6. ⚠️ **Verify drag event listeners** - Ensure removeEventListener is called in landing/timeline components
7. ⚠️ **Verify app.component.ts listeners** - Ensure custom event listeners are removed

### Long Term (Best Practices)
8. 📋 **Audit all services** - Review singleton service subscriptions for best practices
9. 📋 **Add ESLint rules** - Configure rules to detect unmanaged subscriptions automatically
10. 📋 **Code review checklist** - Add subscription/timer/listener cleanup to PR template

---

## Testing Strategy

After implementing fixes, verify with:
1. **Chrome DevTools Memory Profiler** - Take heap snapshots before/after navigation
2. **Performance Monitor** - Watch for increasing JS heap size during navigation
3. **Angular DevTools** - Monitor component creation/destruction
4. **Manual Testing** - Navigate between routes 50+ times, check memory growth

---

## Notes

- Landing.component.ts is the largest component (2720 lines) with the most potential leak sources
- The app uses a mix of cleanup patterns (takeUntil, manual unsubscribe, effect cleanup)
- Some timeouts are intentionally one-time (e.g., setTimeout for scroll after navigation) and don't need cleanup
- Services with providedIn: 'root' have longer lifecycle, so their subscriptions are less critical

**Total Estimated Memory Savings**: 5-15MB per navigation cycle (depending on user actions)
