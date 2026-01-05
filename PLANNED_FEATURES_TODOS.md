# 🚀 Planned Features - TODO List Format

**Format:** Copy section number and paste to add tasks to current todo list

---

## 🧠 SMART INSIGHTS & AI

### Feature 1.1: Weekly Insights
- **Title:** Implement Weekly Insights Dashboard
- **Description:** Show comparisons with WHO percentile (sleep, weight, feeding) + weekly trends with alerts
- **Priority:** HIGH
- **Effort:** 3 sprints (Medium)
- **Type:** Feature
- **Monetization:** Pro only
- **Components:** InsightsComponent, InsightsService, WHO-percentile-service
- **DB Changes:** queries for trend calculations
- **Acceptance Criteria:**
  - Display weekly sleep vs WHO average
  - Display weekly weight vs WHO percentile (P3, P50, P97)
  - Display feeding adequacy % vs recommended
  - Show trend arrow (up/down/stable)
  - Color-coded status (red/yellow/green)

---

### Feature 1.2: Anomaly Detection
- **Title:** Implement Anomaly Detection Alerts
- **Description:** Auto-detect and alert on: weight drop >5%, fragmented sleep, skipped meals, dehydration
- **Priority:** HIGH
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **Monetization:** Pro only
- **Services:** AnomalyDetectionService, NotificationService
- **DB Changes:** anomaly_rules table, alerts history
- **Acceptance Criteria:**
  - Weight drop detection (>5% in 7 days)
  - Sleep fragmentation detection (>6 interruptions/night)
  - Feeding skip detection (>2 consecutive missed)
  - Dehydration detection (lapte < recommended for 3 days)
  - Push notification on anomaly
  - Dismiss/snooze anomaly alert

---

### Feature 1.3: AI-like Recommendations
- **Title:** Implement Personalized AI Recommendations
- **Description:** Suggest actions based on actual data patterns (move nap time, introduce new food, increase hydration)
- **Priority:** MEDIUM
- **Effort:** 4 sprints (High)
- **Type:** Feature
- **Monetization:** Pro only
- **Services:** RecommendationService, MLService
- **DB Changes:** recommendations table, user_preferences
- **Acceptance Criteria:**
  - Suggest nap time adjustment based on sleep patterns
  - Suggest new food introduction when ready
  - Suggest hydration increase when low
  - Rate recommendation (user feedback)
  - Learn from feedback (improve suggestions)

---

## 📅 AUTOMATIZARE & PRODUCTIVITATE

### Feature 2.1: Quick Add Buttons
- **Title:** Implement Quick Add / Smart Input
- **Description:** One-tap add from home screen (feeding, sleep, meds) with smart defaults
- **Priority:** HIGH
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **UI:** Home screen widget buttons, quick modals
- **Acceptance Criteria:**
  - "Add feeding" button → pre-fill last amount/type
  - "Start sleep" → timer with stop button
  - "Quick note" → rapid text/voice entry
  - Undo button (30 sec window)
  - Visual feedback (success/error)

---

### Feature 2.2: Smart Notifications
- **Title:** Implement Adaptive Push Notifications
- **Description:** Reminders for feeding, sleep, meds with smart timing and no spam
- **Priority:** HIGH
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **Services:** NotificationService, FCM integration
- **DB Changes:** notification_settings table, notification_history
- **Acceptance Criteria:**
  - Feeding reminders (configurable interval)
  - Sleep time reminders (daily)
  - Medicine reminders (configurable)
  - Snooze option (repeat in 30 min)
  - Quiet hours (22:00 - 07:00)
  - Per-category max 3/day rule
  - In-app + Push (PWA friendly)

---

### Feature 2.3: Batch Operations
- **Title:** Implement Batch Edit/Delete
- **Description:** Select multiple entries and perform bulk actions
- **Priority:** LOW
- **Effort:** 1 sprint (Low)
- **Type:** Feature
- **UI:** Multi-select checkbox, bulk action toolbar
- **Acceptance Criteria:**
  - Multi-select entries (date range)
  - Bulk delete
  - Bulk edit (e.g., change type)
  - Confirm before action
  - Undo support

---

## 👨‍👩‍👧 FAMILY & SHARING

### Feature 3.1: Multiple Caregivers (View/Edit)
- **Title:** Implement Multiple Caregivers with Role-based Access
- **Description:** Add mom, dad, grandparents with different permissions (view/edit/manage)
- **Priority:** HIGH
- **Effort:** 3 sprints (Medium-High)
- **Type:** Feature
- **Services:** AccessControlService, AuthService
- **DB Changes:** NEW TABLE: user_children_access (user_id, child_id, role, created_at)
- **Roles:** Editor, Viewer, Viewer-only (grandparents)
- **Acceptance Criteria:**
  - Invite caregiver via email
  - Set role: Editor, Viewer
  - Revoke access
  - Editor can add/edit entries
  - Viewer can only read
  - Audit log (who did what)

---

### Feature 3.2: Real-time Sync
- **Title:** Implement Real-time Data Sync (WebSocket)
- **Description:** When one caregiver adds data, others see it instantly
- **Priority:** MEDIUM
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **Tech:** WebSocket (Supabase Realtime) or Socket.io
- **Acceptance Criteria:**
  - Subscribe to child data updates
  - Receive updates <1 second
  - Conflict resolution (last-write-wins)
  - Offline queue + sync
  - Visual indicator "syncing..."

---

### Feature 3.3: Family Sharing Settings
- **Title:** Implement Family Sharing Dashboard
- **Description:** Manage who has access to which child, see activity log
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** UI/Settings
- **UI:** New /family-settings page
- **Acceptance Criteria:**
  - List active caregivers
  - Add/remove caregiver
  - Change role
  - View activity log (who did what when)
  - Remove a caregiver

---

## 🧾 MEDICAL & PROFESSIONAL

### Feature 4.1: Export PDF for Doctor
- **Title:** Implement Export to PDF Report
- **Description:** Generate professional PDF with weight/sleep/feeding charts for pediatrician
- **Priority:** HIGH
- **Effort:** 1-2 sprints (Medium)
- **Type:** Feature
- **Libraries:** pdfkit, chart-image-generation
- **Acceptance Criteria:**
  - Select date range
  - Choose categories (weight, sleep, feeding, vaccines)
  - Include WHO percentile charts
  - Header: child name, DOB, export date
  - Footer: app branding
  - Download as PDF

---

### Feature 4.2: Advanced Health Profile
- **Title:** Implement Medical History Profile
- **Description:** Track allergies, medical conditions, birth details, prematureness
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** Feature
- **DB Changes:** EXTEND children table with: allergies[], conditions[], birth_gestational_weeks, apgar_score
- **UI:** New /health-profile page
- **Acceptance Criteria:**
  - Add/edit allergies with severity
  - Add/edit medical conditions
  - Auto-correct age for premature babies
  - Display APGAR score if provided
  - Edit anytime

---

### Feature 4.3: Medical Records Tracker
- **Title:** Implement Doctor Visit & Medical Record Tracking
- **Description:** Log doctor visits, diagnoses, recommendations, attach documents
- **Priority:** MEDIUM
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **DB Changes:** NEW TABLE: medical_records (id, child_id, doctor_name, date, diagnosis, recommendation, attachments[], next_checkup)
- **UI:** Timeline view + detail modal
- **Acceptance Criteria:**
  - Log doctor visit (date, pediatrician, diagnosis)
  - Add recommendations
  - Upload photo/PDF (prescription, analysis)
  - Set next check-up date
  - Edit/delete visits
  - Search/filter by date

---

## 📊 DATA CONTROL

### Feature 5.1: Export Data (CSV/Excel/JSON)
- **Title:** Implement Data Export Functionality
- **Description:** Export all data to CSV, Excel, or JSON for backup/analysis
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** Feature
- **Libraries:** papaparse, xlsx
- **Acceptance Criteria:**
  - Select export format (CSV, Excel, JSON)
  - Choose date range
  - Choose categories to include
  - Download file
  - Include metadata (export date, app version)

---

### Feature 5.2: Data Import
- **Title:** Implement Data Import from CSV/Excel
- **Description:** Allow users to import data from other apps or their own backups
- **Priority:** LOW
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **Acceptance Criteria:**
  - Upload CSV/Excel file
  - Auto-detect columns
  - Manual mapping if needed
  - Duplicate detection (same entry twice)
  - Merge or replace strategy
  - Preview before import
  - Undo import

---

### Feature 5.3: Full Audit Log
- **Title:** Implement Activity Audit Log
- **Description:** Track who added what, when, from which device, with edit history
- **Priority:** MEDIUM
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **DB Changes:** NEW TABLE: activity_log (id, child_id, user_id, action, entity_type, entity_id, old_value, new_value, timestamp, device_info)
- **Acceptance Criteria:**
  - Log all CRUD operations
  - Show who/when/what changed
  - Edit history (before/after values)
  - Filter by user, date, action type
  - Export audit log

---

## 🎨 UX / DELIGHT

### Feature 6.1: Daily Score Card
- **Title:** Implement Daily Score / Health Summary
- **Description:** Composite metric (0-100) based on sleep, feeding, health, development
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** Feature
- **UI:** Home screen prominent card, weekly chart
- **Calculation:** Sleep(30%) + Feeding(30%) + Health(30%) + Development(10%)
- **Acceptance Criteria:**
  - Calculate daily score (0-100)
  - Color-coded (red/yellow/green)
  - Tap for breakdown
  - Weekly trend chart
  - Historical scores

---

### Feature 6.2: Badges & Achievements
- **Title:** Implement Collectible Badges System
- **Description:** Award badges for milestones (first tooth, full night sleep, 100 days old, etc.)
- **Priority:** LOW
- **Effort:** 1 sprint (Low)
- **Type:** Gamification
- **DB Changes:** NEW TABLE: achievements (id, child_id, badge_name, unlocked_date)
- **Badges:**
  - "First full night" (8+ hours sleep)
  - "First tooth" 🦷
  - "First food" (allergen safely introduced)
  - "100 days old"
  - "Vaccination complete"
  - "7-day sleep streak"
  - "10-day no skips"
- **Acceptance Criteria:**
  - Auto-unlock badges
  - Display on profile
  - Share achievement
  - Notification on unlock

---

### Feature 6.3: Memory Moments
- **Title:** Implement Timeline with Photos & Voice Notes
- **Description:** Add photos/captions/voice notes to any date, auto-generate monthly recaps
- **Priority:** LOW
- **Effort:** 2 sprints (Medium)
- **Type:** Feature
- **UI:** Gallery view, timeline view
- **DB Changes:** EXTEND entries: photos[], voice_notes[], captions
- **Acceptance Criteria:**
  - Upload photos to entries
  - Add captions
  - Record voice notes
  - Gallery view (chronological)
  - Monthly recap (auto-generated)
  - Share memories (family only)

---

## 🔐 BUSINESS & GROWTH

### Feature 7.1: Family Plan
- **Title:** Implement Family Plan (Pricing)
- **Description:** +2 additional caregivers, shared data, 20% discount
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** Monetization
- **Stripe:** New product + pricing
- **Acceptance Criteria:**
  - Create Family Plan pricing in Stripe
  - Switch from monthly to family in settings
  - Add 2 caregivers included
  - Save 20% vs 2x monthly

---

### Feature 7.2: Annual Plan
- **Title:** Implement Annual Subscription Plan
- **Description:** Pay for 10 months, get 12 (20% discount)
- **Priority:** MEDIUM
- **Effort:** <1 sprint
- **Type:** Monetization
- **Stripe:** Duplicate monthly pricing with interval: yearly
- **Acceptance Criteria:**
  - Annual plan option on upgrade page
  - 20% discount clearly shown
  - Auto-renew yearly

---

### Feature 7.3: Gift Subscription
- **Title:** Implement Gift Code System
- **Description:** Generate gift codes for friends/family (x days free Pro)
- **Priority:** LOW
- **Effort:** 1 sprint (Low)
- **Type:** Growth/Monetization
- **DB Changes:** NEW TABLE: gift_codes (code, days_free, issuer_id, claimed_by, created_at, claimed_at)
- **Acceptance Criteria:**
  - Generate gift code (shareable link)
  - Claim code = get x days free
  - One-time use
  - Expiration date (30 days)
  - Track who used code

---

### Feature 7.4: Referral Program
- **Title:** Implement Referral Rewards
- **Description:** Invite friend → both get 5 days trial extension
- **Priority:** LOW
- **Effort:** 1 sprint (Low)
- **Type:** Growth
- **DB Changes:** NEW TABLE: referrals (referrer_id, referee_id, bonus_days, created_at, accepted)
- **Acceptance Criteria:**
  - Share referral link
  - Track conversions
  - Both get 5 days bonus on signup
  - Show referral status

---

### Feature 7.5: Invite Partner Flow
- **Title:** Implement "Invite Dad" Onboarding
- **Description:** Easy flow to invite second caregiver with pre-filled email
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** Growth/UX
- **UI:** Button on landing → email input → send invitation
- **Acceptance Criteria:**
  - "Invite dad/mom/grandpa" CTA on home
  - Email invitation
  - One-click accept
  - Pre-created account
  - Instant access to child data

---

## 🧪 TECHNICAL DEBT

### Feature 8.1: Feature Flags (Kill Switches)
- **Title:** Implement Feature Flag System
- **Description:** Server-side feature toggles for gradual rollout, A/B testing, emergency kill switches
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** DevOps
- **Solution:** Supabase table OR LaunchDarkly
- **DB Changes:** NEW TABLE: feature_flags (id, flag_name, enabled, rollout_percentage, variants)
- **Acceptance Criteria:**
  - Create flags in Supabase
  - Toggle on/off instantly
  - Gradual rollout (10% → 50% → 100%)
  - A/B variant support
  - Client-side caching (5 min TTL)

---

### Feature 8.2: Background Sync (PWA)
- **Title:** Implement Queue & Background Sync
- **Description:** Queue requests when offline, auto-sync when back online
- **Priority:** MEDIUM
- **Effort:** 2 sprints (Medium)
- **Type:** PWA Enhancement
- **Tech:** Service Worker, IndexedDB
- **Acceptance Criteria:**
  - Queue requests while offline
  - Auto-sync when online
  - "Syncing..." indicator
  - Retry on failure
  - User notification on sync complete

---

### Feature 8.3: Conflict Resolution
- **Title:** Implement Data Conflict Handling
- **Description:** Handle conflicts when offline edits conflict with server (last-write-wins or merge)
- **Priority:** MEDIUM
- **Effort:** 1 sprint (Low)
- **Type:** Data Integrity
- **Strategy:** Last-write-wins by default, merge for non-overlapping fields
- **Acceptance Criteria:**
  - Detect conflicting edits
  - Apply last-write-wins
  - Log conflicts
  - User notification if conflict
  - Manual review option

---

### Feature 8.4: Performance Monitoring
- **Title:** Implement Analytics & Monitoring
- **Description:** Track feature usage, error rates, API latency, conversion funnel
- **Priority:** LOW
- **Effort:** 1 sprint (Low)
- **Type:** DevOps
- **Tools:** Sentry (errors), Google Analytics (usage), custom dashboards
- **Acceptance Criteria:**
  - Error tracking (Sentry)
  - Page view analytics
  - Feature usage heatmap
  - API latency tracking
  - Conversion funnel (free → trial → paid)
  - Custom dashboards

---

### Feature 8.5: End-to-End Encryption
- **Title:** Implement E2E Encryption for Medical Data
- **Description:** Encrypt medical records, personal data at rest and in transit
- **Priority:** LOW
- **Effort:** 2 sprints (Medium)
- **Type:** Security
- **Tech:** libsodium.js or tweetnacl.js, sealed boxes
- **Acceptance Criteria:**
  - Encrypt medical_records table
  - Decrypt client-side
  - Key management
  - Backward compatible (optional)

---

## 📋 TOP 5 MUST-HAVE (NEXT PRIORITIES)

```
1. Feature 1.1: Weekly Insights
   - Effort: 3 sprints | Priority: HIGH | Monetization: Pro

2. Feature 2.2: Smart Notifications  
   - Effort: 2 sprints | Priority: HIGH | Impact: Retention

3. Feature 3.1: Multiple Caregivers
   - Effort: 3 sprints | Priority: HIGH | Impact: Parents LOVE

4. Feature 4.1: Export PDF
   - Effort: 1-2 sprints | Priority: HIGH | Impact: Professional grade

5. Feature 6.1: Daily Score
   - Effort: 1 sprint | Priority: MEDIUM | Impact: Engagement
```

---

## Quick Copy-Paste Templates

### To Add a Feature to TODO List:
```
- Title: [Feature Title]
- Description: [What it does]
- Priority: [HIGH/MEDIUM/LOW]
- Effort: [X sprints / effort level]
- Type: [Feature/UI/Monetization/DevOps]
- Monetization: [Pro only / Free / N/A]
- Dependencies: [List of related features]
- Acceptance Criteria:
  - [ ] Criterion 1
  - [ ] Criterion 2
  - [ ] Criterion 3
```

---

**Last Updated:** January 4, 2026  
**Status:** Ready for Sprint Planning
