# Timer Notification System Guide

## Overview
The Timer Notification Service (`TimerNotificationService`) monitors running timers in the application and sends notifications when timers are about to expire or have expired.

## Features
- ✅ Real-time timer monitoring for:
  - Breastfeeding sessions (max 3 hours with 5-min warning)
  - Treatment dose countdowns (1 hour lookback with dynamic threshold)
- ✅ Toast notifications when timers approach expiry
- ✅ Automatic timer cleanup
- ✅ Multi-language support (Romanian, English, Italian)
- ✅ Configurable thresholds per timer

## Implementation Details

### Timer Thresholds

#### Breastfeeding Timer
- **Max Duration**: 3 hours (10,800 seconds)
- **Warning Threshold**: 5 minutes (300 seconds) before limit
- **Notification Type**: Warning toast with auto-dismiss
- **ID Format**: `breastfeeding-timer`

#### Treatment Dose Timer
- **Monitoring Window**: Up to 1 hour before scheduled dose
- **Dynamic Threshold**: 10% of remaining time (minimum 5 minutes)
- **Notification Type**: Warning toast with auto-dismiss
- **ID Format**: `dose-{treatmentId}`

## Usage

### 1. Register a Timer

```typescript
import { TimerNotificationService } from '../../services/timer-notification.service';

export class MyComponent {
  private timerNotification = inject(TimerNotificationService);

  startMyTimer() {
    // Register a timer
    this.timerNotification.registerTimer(
      'my-timer-id',           // Unique identifier
      'My Timer',              // Display title
      300,                     // Seconds remaining
      3600,                    // Total duration in seconds
      60                       // Threshold (optional, default 60 sec)
    );
  }
}
```

### 2. Update Timer Status

Update the remaining time whenever your timer interval updates:

```typescript
// In your setInterval callback
const timeRemaining = Math.max(0, maxTime - elapsed);
this.timerNotification.updateTimer('my-timer-id', timeRemaining);
```

### 3. Unregister Timer

Stop monitoring a timer:

```typescript
this.timerNotification.unregisterTimer('my-timer-id');
```

### 4. Clear All Timers

Clear all registered timers at once:

```typescript
this.timerNotification.clearAll();
```

## Notification Messages

### Breastfeeding Timer
- **Warning**: "⏱️ Cronometru alăptare expiră în 5 minute" (RO)
- **Expired**: "⏱️ Cronometru alăptare a expirat!" (RO)

### Treatment Dose Timer
- **Warning**: "{medicine name} - {dosage} expiră în X minute"
- **Expired**: "{medicine name} - {dosage} a expirat!"

## Translation Keys

All notifications use the following i18n keys:

```json
{
  "timers": {
    "oneMinute": "1 minut",
    "minutes": "{{count}} minute",
    "timerAlert": "Alarmă timerului",
    "aboutToExpire": "{{title}} expiră în {{time}}",
    "timerExpired": "{{title}} a expirat!"
  }
}
```

## Component Integration

### Landing Component (Breastfeeding)
- **File**: `src/app/components/landing/landing.component.ts`
- **Integration Points**:
  - `startBreastfeedingTimer()`: Registers timer
  - `startBreastfeedingTimer()` loop: Updates timer every second
  - `stopBreastfeedingTimer()`: Unregisters timer

### Treatments Component (Doses)
- **File**: `src/app/components/treatments/treatments.component.ts`
- **Integration Points**:
  - `ngOnInit()`: Starts monitoring loop
  - `monitorTreatmentTimers()`: Monitors active treatment doses

## Architecture

The service uses:
1. **Active Alerts Map**: Stores all registered timers by ID
2. **Monitoring Interval**: Checks timers every 5 seconds
3. **Sent Notifications Set**: Tracks which timers have already notified
4. **Toast Service**: Delivers notifications to user
5. **Translate Service**: Localizes all messages

## Performance Considerations

- Monitoring interval: 5 seconds (reduces CPU usage)
- Automatic cleanup when no timers active
- Single global monitoring loop for all timers
- Memory efficient with Map/Set data structures

## Future Enhancements

1. **Push Notifications**: Integrate with `PushNotificationService` for background notifications
2. **Sound Alerts**: Add audio notification option
3. **Persistent Storage**: Save timer state for recovery after page reload
4. **Custom Thresholds**: Allow users to configure notification timing
5. **Timer History**: Track completed timers for analytics

## Testing

To test timer notifications:

1. **Breastfeeding Timer**:
   - Start breastfeeding from landing page
   - Wait ~3 hours (or reduce max time in code to 1 minute for testing)
   - Should see warning at 5 minutes before limit

2. **Treatment Doses**:
   - Add treatment with dose schedule
   - View treatments page
   - Should see warning as dose time approaches
