# 🎬 Video Demo Generation - Complete Setup

## What You Now Have

### Files Created

1. **`e2e/playwright/demo-videos.spec.ts`** - 10 focused demo tests
   - Login flow
   - Add child modal
   - Vaccinations tracking
   - Measurements tracking
   - Diapers tracking
   - Sleep tracking
   - Settings & profile
   - Full desktop walkthrough
   - Google Drive sync
   - PWA installation

2. **`generate-demos.ps1`** - Windows PowerShell script
   - Auto-detects if app is running
   - Runs Playwright tests
   - Optional auto-conversion to MP4
   - Helpful tips and next steps

3. **`generate-demos.sh`** - macOS/Linux Bash script
   - Same functionality as PowerShell
   - Chmod executable for easy running

4. **Documentation**
   - `DEMO_VIDEOS_GUIDE.md` - Complete 300+ line guide
   - `DEMO_VIDEOS_QUICK_REFERENCE.md` - Commands cheat sheet
   - `VIDEO_EDITING_GUIDE.md` - Post-production workflow

## Quick Start (5 minutes)

### Prerequisites
```bash
# Already installed (Playwright)
npm install

# Install FFmpeg (optional but recommended)
# Windows: choco install ffmpeg
# Mac: brew install ffmpeg
# Linux: sudo apt-get install ffmpeg
```

### Generate Videos (Windows)
```powershell
# Make sure app is running
npm start

# In another terminal
.\generate-demos.ps1

# Or with browser visible
.\generate-demos.ps1 -Headed
```

### Generate Videos (Mac/Linux)
```bash
npm start

# In another terminal
chmod +x generate-demos.sh
./generate-demos.sh
```

### Videos Generated
Located in: `e2e/videos/`
- `1-intro-and-login.webm`
- `2-add-child-modal.webm`
- `3-vaccinations-timeline.webm`
- `4-measurements-tracking.webm`
- `5-diapers-global.webm`
- `6-sleep-tracking.webm`
- `7-settings-profile.webm`
- `8-full-walkthrough-desktop.webm`
- `9-google-drive-sync.webm`
- `10-pwa-installation.webm`

## Convert & Optimize

### Quick MP4 Conversion
```bash
# Single file
ffmpeg -i video.webm -c:v libx264 -crf 23 -preset fast video.mp4

# All files (PowerShell)
Get-ChildItem "e2e/videos/*.webm" | ForEach-Object {
    ffmpeg -i $_.FullName -c:v libx264 -crf 23 -preset fast "$($_.DirectoryName)/$($_.BaseName).mp4" -y
}

# All files (Bash)
for f in e2e/videos/*.webm; do ffmpeg -i "$f" -c:v libx264 -crf 23 -preset fast "${f%.webm}.mp4"; done
```

### For Different Platforms

**YouTube (1280x720)**
```bash
ffmpeg -i video.webm -vf scale=1280:720 -c:v libx264 -crf 23 -preset fast youtube.mp4
```

**TikTok/Instagram Reels (720x1280 vertical)**
```bash
ffmpeg -i video.webm -vf scale=720:1280 -c:v libx264 -crf 23 -preset fast vertical.mp4
```

**Facebook (1280x720 compressed)**
```bash
ffmpeg -i video.webm -vf scale=1280:720 -c:v libx264 -crf 28 -preset fast facebook.mp4
```

## Customize Videos

Edit `e2e/playwright/demo-videos.spec.ts`:

```typescript
// Change test account
const TEST_EMAIL = 'your-email@example.com';
const TEST_PASSWORD = 'your-password';
const DEMO_CHILD_NAME = 'Your Child Name';
const DEMO_CHILD_BIRTHDATE = '2023-06-15';
```

## Editing Videos

### Add Intro
```bash
ffmpeg -f lavfi -i color=c=0x3b82f6:s=1280x720:d=3 \
  -vf "drawtext=text='Bebelul Meu':fontsize=60:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2" \
  intro.mp4
```

### Add Background Music
```bash
ffmpeg -i video.mp4 -i music.mp3 -c:v copy -c:a aac -shortest output.mp4
```

### Add Captions
```bash
ffmpeg -i video.mp4 -vf subtitles=captions.srt output.mp4
```

### Add Text Overlay
```bash
ffmpeg -i video.mp4 \
  -vf "drawtext=text='Bebelul Meu':fontsize=40:fontcolor=white:x=10:y=10" \
  output.mp4
```

## Professional Workflow

1. **Record**: Run `generate-demos.ps1` ✅
2. **Convert**: Use FFmpeg to convert WebM → MP4
3. **Edit**: Open in DaVinci Resolve (free)
4. **Add**: Captions, music, intro/outro
5. **Optimize**: For target platform
6. **Upload**: YouTube, TikTok, Instagram, etc.

## File Organization

```
project-root/
├── e2e/
│   ├── playwright/
│   │   ├── demo-videos.spec.ts (NEW)
│   │   └── pwa-demo.spec.ts
│   └── videos/
│       ├── 1-intro-and-login.webm
│       ├── 2-add-child-modal.webm
│       └── ... (8 more files)
├── generate-demos.ps1 (NEW)
├── generate-demos.sh (NEW)
├── DEMO_VIDEOS_GUIDE.md (NEW)
├── DEMO_VIDEOS_QUICK_REFERENCE.md (NEW)
└── VIDEO_EDITING_GUIDE.md (NEW)
```

## Automation Tips

### Scheduled Recording (Windows Task Scheduler)
```powershell
# Create task to run daily at 2 AM
$trigger = New-ScheduledTaskTrigger -Daily -At "2:00 AM"
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-File C:\path\to\generate-demos.ps1"
Register-ScheduledTask -TaskName "BebelulMeuDemos" -Trigger $trigger -Action $action
```

### Batch Upload Script
```powershell
# Upload all MP4s to YouTube (requires YouTube API)
Get-ChildItem "e2e/videos/*.mp4" | ForEach-Object {
    # Use YouTube Data API to upload
    # Requires authentication setup
}
```

## Troubleshooting

### "App not running" error
```bash
# Start app manually
npm start

# In another terminal, run demos
.\generate-demos.ps1
```

### "FFmpeg not found"
```bash
# Windows
choco install ffmpeg

# Mac
brew install ffmpeg

# Linux
sudo apt-get install ffmpeg
```

### Videos too large
```bash
# Reduce quality
ffmpeg -i video.webm -c:v libx264 -crf 28 -r 24 -preset fast small.mp4
```

### Video too short/long
```bash
# Speed up (2x)
ffmpeg -i video.mp4 -filter:v "setpts=0.5*PTS" fast.mp4

# Slow down (0.5x)
ffmpeg -i video.mp4 -filter:v "setpts=2*PTS" slow.mp4
```

## Next Steps

1. ✅ **Generated videos** (you're here!)
2. → **Convert to MP4** (2 minutes)
3. → **Add captions** (10 minutes)
4. → **Add music** (5 minutes)
5. → **Edit in DaVinci Resolve** (optional, 30 minutes)
6. → **Upload to YouTube** (5 minutes)
7. → **Share on social media** (10 minutes)

## Resources

- **Guide**: `DEMO_VIDEOS_GUIDE.md` (300+ lines, detailed)
- **Quick Reference**: `DEMO_VIDEOS_QUICK_REFERENCE.md` (commands cheat sheet)
- **Editing**: `VIDEO_EDITING_GUIDE.md` (post-production workflow)
- **FFmpeg Docs**: https://ffmpeg.org/documentation.html
- **Playwright Docs**: https://playwright.dev/docs/videos

## Pro Tips

1. **Keep originals** - Save WebM files for re-editing
2. **Use consistent naming** - Makes batch processing easier
3. **Test on mobile** - Not all platforms support all codecs
4. **Add subtitles** - Increases engagement by 80%+
5. **Use 16:9 aspect ratio** - Works on all platforms
6. **Keep videos under 2 minutes** - Better engagement
7. **Add call-to-action** - Include app links or website

---

**You're all set! 🎬 Happy recording!**

Questions? Check the detailed guides in the documentation files.
