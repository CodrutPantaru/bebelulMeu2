# 🎬 Quick Demo Video Commands

## Generate Videos

### Windows
```powershell
# Generate all demos (interactive)
.\generate-demos.ps1

# With headed browser (watch recording)
.\generate-demos.ps1 -Headed
```

### macOS/Linux
```bash
chmod +x generate-demos.sh
./generate-demos.sh
```

## Convert WebM to MP4

### Single file
```bash
ffmpeg -i video.webm -c:v libx264 -crf 23 -preset fast video.mp4
```

### All files at once (PowerShell)
```powershell
Get-ChildItem "e2e/videos/*.webm" | ForEach-Object {
    $out = $_.FullName -replace '\.webm$', '.mp4'
    ffmpeg -i $_.FullName -c:v libx264 -crf 23 -preset fast $out -y
}
```

### All files (Bash)
```bash
for f in e2e/videos/*.webm; do ffmpeg -i "$f" -c:v libx264 -crf 23 -preset fast "${f%.webm}.mp4"; done
```

## Common Video Formats

| Platform | Resolution | Aspect Ratio | Command |
|----------|-----------|-------------|---------|
| **YouTube** | 1920x1080 | 16:9 | `ffmpeg -i video.webm -vf scale=1920:1080 -c:v libx264 -preset slow -crf 18 youtube.mp4` |
| **YouTube 720p** | 1280x720 | 16:9 | `ffmpeg -i video.webm -vf scale=1280:720 -c:v libx264 -preset fast video.mp4` |
| **TikTok/Reels/Shorts** | 720x1280 | 9:16 | `ffmpeg -i video.webm -vf scale=720:1280 -c:v libx264 -preset fast short.mp4` |
| **Instagram Stories** | 1080x1080 | 1:1 | `ffmpeg -i video.webm -vf scale=1080:1080 -c:v libx264 -preset fast story.mp4` |
| **Facebook** | 1280x720 | 16:9 | `ffmpeg -i video.webm -vf scale=1280:720 -c:v libx264 -preset fast facebook.mp4` |

## Quality & Size Settings

| Quality | CRF | File Size | Use Case |
|---------|-----|-----------|----------|
| **High** | 18 | Large | YouTube, Portfolio |
| **Medium** | 23 | Medium | Social Media |
| **Low** | 28 | Small | Mobile, Email |

```bash
# Example: Medium quality, fast encoding
ffmpeg -i video.webm -c:v libx264 -crf 23 -preset fast video.mp4
```

## Quick Edits

### Cut video segment (10s-40s)
```bash
ffmpeg -i video.mp4 -ss 00:00:10 -t 00:00:30 -c copy segment.mp4
```

### Add background music
```bash
ffmpeg -i video.mp4 -i music.mp3 -c:v copy -c:a aac -shortest output.mp4
```

### Add text overlay
```bash
ffmpeg -i video.mp4 -vf "drawtext=text='My App':fontsize=30:fontcolor=white:x=10:y=10" output.mp4
```

### Add subtitles
```bash
ffmpeg -i video.mp4 -vf subtitles=subs.srt output.mp4
```

## File Management

### Check video info
```bash
ffprobe video.mp4
```

### List all generated videos
```bash
# PowerShell
Get-ChildItem e2e/videos | Format-Table Name, Length

# Bash
ls -lh e2e/videos/
```

### Delete all WebM files (keep MP4)
```bash
# PowerShell
Remove-Item e2e/videos/*.webm

# Bash
rm e2e/videos/*.webm
```

## Testing

### Run specific test
```bash
npx playwright test e2e/playwright/demo-videos.spec.ts -g "add-child"
```

### Run with UI
```bash
npx playwright test e2e/playwright/demo-videos.spec.ts --ui
```

### Debug mode
```bash
npx playwright test e2e/playwright/demo-videos.spec.ts --debug
```

## Upload to Platforms

### YouTube
1. 1080p or 720p MP4
2. Add title, description, tags
3. Set thumbnail
4. Schedule or publish

### TikTok/Instagram Reels/Shorts
1. Convert to 9:16 vertical
2. Keep under 60s (TikTok), 90s (Reels), 60s (Shorts)
3. Add captions
4. Post with hashtags

### Facebook
1. 1280x720 MP4
2. Square or landscape
3. Auto-play sound off
4. Add captions for accessibility

## Need Help?

- **FFmpeg docs**: https://ffmpeg.org/documentation.html
- **Playwright docs**: https://playwright.dev/docs/videos
- **YouTube specs**: https://support.google.com/youtube/answer/6375112

---

**Pro tip**: Always keep original WebM files for re-editing later! 💾
