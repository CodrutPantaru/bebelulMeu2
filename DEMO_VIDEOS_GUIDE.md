# 🎬 Bebelul Meu - Demo Video Generation Guide

## Overview

This guide explains how to generate professional presentation videos/clips for Bebelul Meu using Playwright and FFmpeg.

## Prerequisites

### 1. Install FFmpeg (for video conversion and editing)

**Windows:**
```bash
# Using chocolatey
choco install ffmpeg

# Or using winget
winget install FFmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

**Linux:**
```bash
sudo apt-get install ffmpeg
```

### 2. Install Node dependencies
```bash
npm install
```

### 3. Ensure app is running
```bash
npm start
# App should be available at http://localhost:4200
```

## Quick Start

### Windows (PowerShell)
```powershell
# Run with all options
.\generate-demos.ps1 -Headed

# Or just defaults
.\generate-demos.ps1
```

### macOS/Linux (Bash)
```bash
chmod +x generate-demos.sh
./generate-demos.sh
```

## Available Demo Videos

The script generates 10 focused demo clips:

### 1. **Login & Authentication** (45s)
- `1-intro-and-login.webm`
- Shows email/password login flow
- Redirect to landing page

### 2. **Add Child Modal** (1m)
- `2-add-child-modal.webm`
- Creating a new child profile
- Form filling and validation
- Default birth date feature

### 3. **Vaccinations Timeline** (1m 30s)
- `3-vaccinations-timeline.webm`
- Free feature showcase
- Vaccination schedule
- Progress tracking

### 4. **Measurements Tracking** (1m)
- `4-measurements-tracking.webm`
- Pro feature
- Height, weight, head circumference
- Growth charts

### 5. **Diapers Tracking** (1m)
- `5-diapers-global.webm`
- Free, global inventory
- Shared diapers tracking
- Statistics

### 6. **Sleep Tracking** (1m 30s)
- `6-sleep-tracking.webm`
- Sleep duration and quality
- Sleep analytics
- Weekly/monthly trends

### 7. **Settings & Profile** (1m)
- `7-settings-profile.webm`
- User profile
- App settings
- Google Drive sync status

### 8. **Full App Walkthrough (Desktop)** (3-4m)
- `8-full-walkthrough-desktop.webm`
- Complete app tour
- Multiple pages
- Desktop resolution (1280x720)

### 9. **Google Drive Sync** (1m)
- `9-google-drive-sync.webm`
- Cloud synchronization feature
- Sync status indicator
- Data backup

### 10. **PWA Installation** (45s)
- `10-pwa-installation.webm`
- Progressive Web App
- Install prompt
- Mobile app experience

## Video Processing

### Convert WebM to MP4

```bash
ffmpeg -i video.webm -c:v libx264 -crf 23 -preset fast video.mp4
```

**Parameters:**
- `-crf 23`: Quality (0-51, lower = better, default 23 = good balance)
- `-preset fast`: Speed (ultrafast, superfast, veryfast, faster, fast, medium, slow, slower)

### Compress Videos

```bash
# High compression (smaller file, slightly lower quality)
ffmpeg -i video.mp4 -c:v libx264 -crf 28 -preset slow compressed.mp4

# Medium compression
ffmpeg -i video.mp4 -c:v libx264 -crf 23 -preset medium video.mp4

# Low compression (larger file, better quality)
ffmpeg -i video.mp4 -c:v libx264 -crf 18 -preset slow video.mp4
```

### Resize Video (for different platforms)

```bash
# 720p (YouTube, general)
ffmpeg -i video.webm -vf scale=1280:720 -c:v libx264 -preset slow video_720p.mp4

# 1080p (High quality)
ffmpeg -i video.webm -vf scale=1920:1080 -c:v libx264 -preset slow video_1080p.mp4

# 480p (Mobile, Instagram Stories)
ffmpeg -i video.webm -vf scale=854:480 -c:v libx264 -preset fast video_480p.mp4

# 9:16 aspect ratio (TikTok, Instagram Reels, YouTube Shorts)
ffmpeg -i video.webm -vf scale=720:1280 -c:v libx264 -preset fast video_vertical.mp4
```

### Cut Video Segments

```bash
# Extract a 30-second clip starting at 10 seconds
ffmpeg -i video.mp4 -ss 00:00:10 -t 00:00:30 -c copy segment.mp4

# Cut from 1:30 to 3:45
ffmpeg -i video.mp4 -ss 00:01:30 -to 00:03:45 -c copy segment.mp4
```

### Add Background Music

```bash
# Add music with video audio mixed in
ffmpeg -i video.mp4 -i music.mp3 -c:v copy -c:a aac -filter_complex "[0:a][1:a]amerge=inputs=2[a]" -map 0:v -map "[a]" -shortest output.mp4

# Replace audio with music
ffmpeg -i video.mp4 -i music.mp3 -c:v copy -c:a aac -map 0:v:0 -map 1:a:0 -shortest output.mp4
```

### Add Subtitles

```bash
# Add SRT subtitles
ffmpeg -i video.mp4 -vf subtitles=subtitles.srt output.mp4

# Burn subtitles (permanent, can't be turned off)
ffmpeg -i video.mp4 -vf "subtitles=subtitles.srt:force_style='FontSize=20,MarginL=10,MarginR=10,MarginV=10'" output.mp4
```

### Add Text Overlay

```bash
# Add text at top-left
ffmpeg -i video.mp4 -vf "drawtext=text='Bebelul Meu':fontsize=30:fontcolor=white:x=10:y=10" output.mp4

# Add custom timestamp
ffmpeg -i video.mp4 -vf "drawtext=text='%{strftime\:%H\:%M\:%S}':fontsize=24:fontcolor=white:x=10:y=h-50" output_with_time.mp4
```

### Batch Convert All Videos

**PowerShell:**
```powershell
$videos = Get-ChildItem "e2e/videos/*.webm"
foreach ($video in $videos) {
    $output = $video.FullName -replace '\.webm$', '.mp4'
    ffmpeg -i $video.FullName -c:v libx264 -crf 23 -preset fast $output -y
    Write-Host "✅ Converted: $($video.Name)"
}
```

**Bash:**
```bash
for video in e2e/videos/*.webm; do
    output="${video%.webm}.mp4"
    ffmpeg -i "$video" -c:v libx264 -crf 23 -preset fast "$output"
    echo "✅ Converted: $(basename $video)"
done
```

## Platform-Specific Optimization

### YouTube
```bash
# Recommended: 1080p or 720p, 16:9 aspect ratio
ffmpeg -i video.webm -vf scale=1920:1080 -c:v libx264 -preset slow -crf 18 youtube.mp4
```

### TikTok / Instagram Reels / YouTube Shorts
```bash
# Vertical video: 9:16 aspect ratio, 720x1280 recommended
ffmpeg -i video.webm -vf scale=720:1280,setsar=1:1 -c:v libx264 -preset fast -crf 23 short.mp4
```

### Instagram Stories
```bash
# Square: 1080x1080
ffmpeg -i video.webm -vf "scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2" story.mp4
```

### Facebook
```bash
# 16:9 at 1200x675 or higher
ffmpeg -i video.webm -vf scale=1280:720 -c:v libx264 -preset fast -crf 23 facebook.mp4
```

## Customization

### Modify Demo Scenarios

Edit `e2e/playwright/demo-videos.spec.ts` to:
- Change test data (child name, email, etc.)
- Add more interactions (e.g., adding measurements)
- Modify navigation flow
- Add wait times for slower interactions

### Example: Add a Measurement Entry

```typescript
test('4-measurements-tracking-with-entry', async ({ page }) => {
  // ... login and navigation ...
  
  // Click add measurement
  await page.click('button:has-text("➕")');
  await page.waitForTimeout(1000);

  // Select measurement type (Height)
  await page.click('button:has-text("📏 Înălțime")');
  await page.waitForTimeout(500);

  // Enter value
  await page.fill('input[placeholder*="cm"]', '75');
  await page.waitForTimeout(300);

  // Save
  await page.click('button:has-text("Salvează")');
  await page.waitForTimeout(1500);
});
```

## Advanced: Create Marketing Video

### Step 1: Generate clips
```powershell
.\generate-demos.ps1
```

### Step 2: Convert and edit
```bash
# Convert all to MP4
ffmpeg -i 1-intro-and-login.webm -c:v libx264 -crf 23 1-intro.mp4
ffmpeg -i 2-add-child-modal.webm -c:v libx264 -crf 23 2-add-child.mp4
ffmpeg -i 3-vaccinations-timeline.webm -c:v libx264 -crf 23 3-vaccines.mp4
```

### Step 3: Concatenate videos
```bash
# Create file list
echo "file '1-intro.mp4'" > concat.txt
echo "file '2-add-child.mp4'" >> concat.txt
echo "file '3-vaccines.mp4'" >> concat.txt

# Concatenate
ffmpeg -f concat -safe 0 -i concat.txt -c copy marketing.mp4
```

### Step 4: Add intro/outro
```bash
# Add 5-second intro (black screen with text)
ffmpeg -f lavfi -i color=black:s=1280x720:d=5 -vf "drawtext=text='Bebelul Meu':fontsize=60:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2" intro.mp4

# Concatenate intro + content + outro
echo "file 'intro.mp4'" > final.txt
echo "file 'marketing.mp4'" >> final.txt
echo "file 'outro.mp4'" >> final.txt
ffmpeg -f concat -safe 0 -i final.txt -c copy final-marketing.mp4
```

## Troubleshooting

### WebM file is too large
```bash
# Reduce bitrate and frame rate
ffmpeg -i video.webm -c:v libx264 -crf 28 -r 24 -preset fast small.mp4
```

### Video has no audio
```bash
# Check if input has audio
ffprobe video.webm

# Mute video if needed
ffmpeg -i video.webm -c:v copy -an output.webm
```

### FFmpeg not found
Make sure FFmpeg is installed and added to PATH:
```bash
ffmpeg -version
```

## Resources

- [Playwright Video Recording Docs](https://playwright.dev/docs/videos)
- [FFmpeg Documentation](https://ffmpeg.org/documentation.html)
- [FFmpeg Video Encoding Guide](https://trac.ffmpeg.org/wiki/Encode/H.264)
- [YouTube Video Optimization](https://support.google.com/youtube/answer/6375112)

## Tips for Better Videos

1. **Keep videos focused** - Each clip shows one feature
2. **Use consistent pacing** - Add wait times for natural viewing
3. **Optimize for mobile** - Test on phone screens
4. **Add captions** - Increases engagement and accessibility
5. **Include branding** - Logo, colors, consistent intro/outro
6. **Test before uploading** - Play on target platforms
7. **Compress wisely** - Balance file size vs quality
8. **Use subtitles** - For social media (sound off by default)

## Questions?

For more info on Playwright testing, check: `e2e/playwright/README.md`

Happy recording! 🎬📹
