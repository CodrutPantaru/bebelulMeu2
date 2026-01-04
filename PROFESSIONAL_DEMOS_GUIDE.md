# Professional Demo Videos - Complete Feature Showcase

## Overview

The new **professional demo videos** (`demo-videos-professional.spec.ts`) showcase each feature of Bebelul Meu with a consistent, client-focused presentation flow.

## Demo Video Structure

Each feature demo follows this standard flow:

```
Login -> Dashboard -> Select Child -> Feature Page -> Add Item (Demo) -> Return to Dashboard
```

This creates a realistic user journey that potential clients can follow and understand.

## Available Demos (15 Videos)

### Authentication & Setup
1. **Login & Onboarding** (1-login-and-onboarding)
   - Shows login process
   - Empty state with child creation
   - First time user experience

### Dashboard
2. **Dashboard & Children Management** (2-dashboard-children)
   - Shows child cards
   - Add child functionality
   - Child selection

### Child-Specific Features (Select Child → Feature → Add Item)

3. **Vaccinations** (3-feature-vaccinations)
   - ✅ FREE Feature
   - Vaccination timeline
   - Scheduled vaccines

4. **Measurements** (4-feature-measurements)
   - 🔒 PRO Feature
   - Height/Weight/Head circumference tracking
   - Add measurement demo

5. **Feeding** (5-feature-feeding)
   - 🔒 PRO Feature
   - Breast/Bottle feeding tracking
   - Add feeding session

6. **Diversificare** (6-feature-diversificare)
   - 🔒 PRO Feature
   - Food introduction timeline
   - Add food item

7. **Teething** (7-feature-teething)
   - 🔒 PRO Feature
   - Tooth tracking
   - Identify erupted teeth

8. **Sleep Tracking** (8-feature-sleep)
   - 🔒 PRO Feature
   - Sleep analytics and charts
   - Add sleep session

9. **Development** (9-feature-development)
   - 🔒 PRO Feature
   - Milestone tracking
   - Add development milestone

### Global Inventories (No Child Selection)

10. **Diapers Global Inventory** (10-global-diapers)
    - ✅ FREE Feature
    - Shared family diaper inventory
    - Low stock alerts

11. **Formula Global Inventory** (11-global-formula)
    - ✅ FREE Feature
    - Shared formula inventory
    - Low stock alerts

### Medical Cabinet

12. **Medicines Cabinet** (12-feature-medicines)
    - 🔒 PRO Feature
    - Medicine storage and alerts
    - Expiration tracking

### Account Management

13. **Settings & Account** (13-settings-account)
    - Profile settings
    - Google Drive sync
    - Subscription info

### Complete Workflows

14. **Complete Workflow - Desktop** (14-complete-workflow-desktop)
    - Full journey on desktop (1280x720)
    - Shows UI responsiveness
    - Feature navigation

15. **Mobile Complete Flow** (15-mobile-complete-flow)
    - Full journey on iPhone 12 (390x844)
    - Mobile navigation
    - Responsive design showcase

## Features by Type

### Free Features (3)
- Vaccinations (Timeline)
- Diapers (Global inventory)
- Formula (Global inventory)

### Pro Features (9)
- Measurements
- Feeding
- Diversificare
- Teething
- Sleep Tracking
- Development
- Medicines Cabinet
- Medicines expiration alerts
- Advanced analytics

## Workflow Pattern

Every feature demo follows this pattern:

```typescript
// 1. Login
await login(page);

// 2. Ensure test data exists (child)
await ensureChildExists(page);

// 3. Select child from dashboard
await selectChild(page);

// 4. Open feature from drawer
await page.click('button:has-text("Feature Name")');

// 5. Navigate to feature page
await page.waitForURL(`${BASE_URL}/feature-path`);

// 6. Show feature content
await page.waitForTimeout(1000);

// 7. Click add item (optional)
const addBtn = page.locator('button').filter({ hasText: '+' });
await addBtn.click();

// 8. Close modal
await page.press('input', 'Escape');

// 9. Return to dashboard
await returnToLanding(page);
```

## Timing Structure

Each demo video is carefully timed for presentation:

- **Login**: 2.5 seconds for form filling + 1.5s delay = 4 seconds total
- **Dashboard**: 1.5-2 seconds to show child cards
- **Feature Navigation**: 2 seconds for page load
- **Content Display**: 1.5-2 seconds per scroll section
- **Add Item Demo**: 1-1.5 seconds
- **Return to Dashboard**: 1.5 seconds

**Total per feature**: 12-18 seconds

## Helper Functions

### login(page)
Logs in with test credentials automatically

### ensureChildExists(page)
Creates test child if needed

### selectChild(page)
Clicks on first child card and opens drawer

### closeDrawer(page)
Closes child options drawer

### returnToLanding(page)
Returns to dashboard

## Device Presets

- **Default**: Mobile (iPhone 12: 390x844)
- **Desktop**: 1280x720 (for workflow demos)
- **Custom**: Add `page.setViewportSize()` for specific resolutions

## Running the Demos

### All Professional Demos
```bash
npx playwright test e2e/playwright/demo-videos-professional.spec.ts
```

### Specific Demo
```bash
npx playwright test e2e/playwright/demo-videos-professional.spec.ts -g "vaccinations"
```

### With Head (See Browser)
```bash
npx playwright test e2e/playwright/demo-videos-professional.spec.ts --headed
```

### Using Automation Script
```powershell
# Windows
.\generate-demos.ps1

# Mac/Linux
./generate-demos.sh
```

## Video Output

Videos are saved to `e2e/videos/`:
- Format: WebM (VP9 codec)
- Naming: `{number}-{feature-name}.webm`
- Size: 2-5 MB per minute of video

## Customization

### Change Test User
```typescript
const TEST_EMAIL = 'your@email.com';
const TEST_PASSWORD = 'YourPassword123!';
```

### Change Child Test Data
```typescript
const DEMO_CHILD_NAME = 'Your Child';
const DEMO_CHILD_BIRTHDATE = '2024-01-15';
```

### Add Custom Timing
```typescript
// Slow down for emphasis
await page.waitForTimeout(3000); // 3 seconds

// Speed up transition
await page.waitForTimeout(500); // 0.5 seconds
```

### Target Specific Feature
```bash
npx playwright test -g "feature-vaccinations"
```

## Converting Videos

### WebM to MP4 (All videos at once)
```powershell
# Windows PowerShell
Get-ChildItem "e2e/videos/*.webm" | ForEach-Object {
    ffmpeg -i $_.FullName -c:v libx264 -crf 23 "$($_.DirectoryName)/$($_.BaseName).mp4" -y
}
```

```bash
# Mac/Linux
for file in e2e/videos/*.webm; do
    ffmpeg -i "$file" -c:v libx264 -crf 23 "${file%.webm}.mp4" -y
done
```

### Optimize for Platform

**YouTube (1080p)**
```bash
ffmpeg -i video.mp4 -vf scale=1920:1080 -c:v libx264 -crf 23 -preset slow youtube.mp4
```

**TikTok (9:16 Vertical)**
```bash
ffmpeg -i video.mp4 -vf scale=720:1280 -c:v libx264 -crf 23 tiktok.mp4
```

**Instagram (1:1 Square)**
```bash
ffmpeg -i video.mp4 -vf scale=1080:1080 -c:v libx264 -crf 23 instagram.mp4
```

**Facebook (16:9)**
```bash
ffmpeg -i video.mp4 -c:v libx264 -crf 28 -preset fast -b:v 1500k facebook.mp4
```

## Client Presentation Use Cases

1. **Product Demo**: Show features 2, 3, 4, 8 (Dashboard + Popular Features)
2. **Free Trial**: Show videos 2, 3, 10, 11 (Free features only)
3. **Pro Upgrade**: Show videos 4-9 (All Pro features)
4. **Mobile App**: Show videos 15 + specific features at 390x844
5. **Desktop Version**: Show video 14 (Complete workflow)
6. **Feature Spotlight**: Show individual feature demo (3-12)

## Troubleshooting

### Videos Not Generated
```bash
# Check app is running
npm start

# Run with --headed to see what's happening
npx playwright test demo-videos-professional.spec.ts --headed
```

### Slow/Missing Elements
```bash
# Increase wait times
await page.waitForTimeout(3000);

# Use explicit wait for elements
await page.locator('selector').waitFor({ timeout: 5000 });
```

### Pro Features Showing Lock Icon
- This is expected! The demo account needs Pro access
- Or temporarily disable proGuard in routes for demo purposes

## Next Steps

1. **Generate Videos**: Run `.\generate-demos.ps1` (Windows) or `./generate-demos.sh` (Mac/Linux)
2. **Convert to MP4**: Use provided FFmpeg commands
3. **Edit Videos**: Add intros, captions, music in DaVinci Resolve
4. **Optimize**: Create platform-specific versions
5. **Upload**: Share on YouTube, TikTok, Instagram, Facebook
6. **Marketing**: Use in landing page, sales emails, ads

---

**Created**: January 4, 2026
**Format**: Playwright Test Automation
**Output**: WebM videos (convertible to MP4, MOV, etc.)
**Use Case**: Professional client presentations and marketing
