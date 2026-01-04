# Quick Start: Professional Demo Videos

## One Command to Generate All Videos

### Windows
```powershell
npm start
# Then in another terminal:
.\generate-demos.ps1
```

### Mac/Linux
```bash
npm start
# Then in another terminal:
chmod +x generate-demos.sh
./generate-demos.sh
```

## What You Get

✅ **15 professional demo videos** showing every feature
✅ **Mobile & Desktop versions** for responsive design
✅ **Free + Pro features** clearly demonstrated
✅ **Complete user workflows** for client presentations
✅ **WebM format** (convertible to MP4 with one command)

## Generated Videos

```
✓ 1-login-and-onboarding.webm       (Login flow)
✓ 2-dashboard-children.webm          (Dashboard)
✓ 3-feature-vaccinations.webm        (Vaccinations)
✓ 4-feature-measurements.webm        (Measurements - PRO)
✓ 5-feature-feeding.webm             (Feeding - PRO)
✓ 6-feature-diversificare.webm       (Diversificare - PRO)
✓ 7-feature-teething.webm            (Teething - PRO)
✓ 8-feature-sleep.webm               (Sleep - PRO)
✓ 9-feature-development.webm         (Development - PRO)
✓ 10-global-diapers.webm             (Diapers - FREE)
✓ 11-global-formula.webm             (Formula - FREE)
✓ 12-feature-medicines.webm          (Medicines - PRO)
✓ 13-settings-account.webm           (Settings)
✓ 14-complete-workflow-desktop.webm  (Desktop flow)
✓ 15-mobile-complete-flow.webm       (Mobile flow)
```

## Quick Conversion (All to MP4)

### Windows PowerShell
```powershell
Get-ChildItem "e2e/videos/*.webm" | ForEach-Object {
    ffmpeg -i $_.FullName -c:v libx264 -crf 23 "$($_.DirectoryName)/$($_.BaseName).mp4" -y
}
```

### Mac/Linux
```bash
for file in e2e/videos/*.webm; do
    ffmpeg -i "$file" -c:v libx264 -crf 23 "${file%.webm}.mp4" -y
done
```

## For Specific Use Cases

### Just Free Features Demo
```bash
npx playwright test demo-videos-professional.spec.ts -g "vaccinations|diapers|formula"
```

### Just Pro Features Demo
```bash
npx playwright test demo-videos-professional.spec.ts -g "measurements|feeding|diversificare|teething|sleep|development|medicines"
```

### Dashboard Only
```bash
npx playwright test demo-videos-professional.spec.ts -g "dashboard"
```

### Mobile Only
```bash
npx playwright test demo-videos-professional.spec.ts -g "mobile-complete-flow"
```

### Desktop Only
```bash
npx playwright test demo-videos-professional.spec.ts -g "workflow-desktop"
```

## Next: Edit Videos

1. **Install DaVinci Resolve** (free version): https://www.blackmagicdesign.com/products/davinciresolve/
2. **Import MP4 files** into a timeline
3. **Add intro/outro** clips
4. **Add text overlays** (feature names, benefits)
5. **Add background music**
6. **Color grade** if needed
7. **Export** for each platform

## Platform-Specific Exports

### YouTube (1080p, good quality)
```bash
ffmpeg -i video.mp4 -vf scale=1920:1080 -c:v libx264 -crf 23 -preset slow youtube.mp4
```

### TikTok (9:16 vertical)
```bash
ffmpeg -i video.mp4 -vf scale=720:1280 -c:v libx264 -crf 23 tiktok.mp4
```

### Instagram (1:1 square)
```bash
ffmpeg -i video.mp4 -vf scale=1080:1080 -c:v libx264 -crf 23 instagram.mp4
```

### Facebook (compressed)
```bash
ffmpeg -i video.mp4 -c:v libx264 -crf 28 -preset fast -b:v 1500k facebook.mp4
```

## Customize Before Running

Edit `e2e/playwright/demo-videos-professional.spec.ts`:

```typescript
// Change test account
const TEST_EMAIL = 'your@email.com';
const TEST_PASSWORD = 'YourPassword123!';

// Change demo child
const DEMO_CHILD_NAME = 'Your Child Name';
const DEMO_CHILD_BIRTHDATE = '2024-01-15';

// Change output directory
const OUTPUT_DIR = 'marketing/videos';
```

## See Videos Being Generated

Run with `--headed` flag to watch:

```bash
npx playwright test demo-videos-professional.spec.ts --headed
```

## Troubleshooting

| Problem | Solution |
|---------|----------|
| App not running | Run `npm start` first |
| Videos not found | Check `e2e/videos/` folder |
| FFmpeg not found | Install from https://ffmpeg.org/ |
| Pro features locked | Create test account with Pro access |
| Slow generation | Close other apps, increase timeout to 180000 |

## Key Differences from Old Tests

| Old | New |
|-----|-----|
| Mixed feature flows | Consistent feature flows |
| No child selection | Always: Select child → Feature |
| No return to dashboard | Always: Return to dashboard |
| Basic demo | Professional client presentation |
| 10 videos | 15 videos |
| Unclear purpose | Clear narrative for each feature |

## One More Thing

After generating and converting to MP4:
1. Upload to unlisted YouTube video first
2. Share link with stakeholders
3. Get feedback
4. Edit in DaVinci
5. Re-export for final upload

---

**Documentation**: See `PROFESSIONAL_DEMOS_GUIDE.md` for complete details
**Time to generate**: ~30-45 minutes for all 15 videos
**Total output**: ~300-400 MB WebM files
**After MP4**: ~150-200 MB MP4 files

Ready? Run: `.\generate-demos.ps1` 🚀
