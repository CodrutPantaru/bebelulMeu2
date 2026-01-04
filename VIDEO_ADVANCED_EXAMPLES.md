# 🎬 Advanced Demo Video Examples

## Custom Demo Scripts

### Example 1: Feature Showcase - "Add Measurement Flow"

```typescript
test('custom-measurement-demo', async ({ page }) => {
  // Login
  await page.goto('http://localhost:4200/login');
  await page.fill('input[type="email"]', 'demo@bebelu.com');
  await page.fill('input[type="password"]', 'DemoPassword123!');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
  await page.waitForTimeout(2000);

  // Navigate to measurements
  const childCard = page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first();
  await childCard.click();
  await page.waitForTimeout(1000);
  
  await page.click('button:has-text("Măsurări")');
  await page.waitForURL('/measurements');
  await page.waitForTimeout(2000);

  // Show current progress
  await page.evaluate(() => window.scrollBy(0, 300));
  await page.waitForTimeout(1500);

  // Click add button
  const addBtn = page.locator('[role="button"]:has-text("+")').last();
  await addBtn.click();
  await page.waitForTimeout(1000);

  // Show type selector
  await page.screenshot({ path: 'screenshots/type-selector.png' });
  await page.waitForTimeout(500);

  // Select height measurement
  await page.click('button:has-text("📏 Înălțime")');
  await page.waitForTimeout(500);

  // Enter height value
  const input = page.locator('input[type="number"]').first();
  await input.click();
  await input.type('75');
  await page.waitForTimeout(500);

  // Show form
  await page.screenshot({ path: 'screenshots/measurement-form.png' });
  await page.waitForTimeout(1000);

  // Save
  await page.click('button:has-text("Salvează")');
  await page.waitForTimeout(2000);

  // Show updated chart
  await page.evaluate(() => window.scrollBy(0, 400));
  await page.waitForTimeout(1500);
});
```

### Example 2: Comparison Demo - "Before & After"

```typescript
test('before-after-demo', async ({ page }) => {
  // BEFORE: Show app without data
  console.log('📹 BEFORE: Empty app state');
  await page.goto('http://localhost:4200/login');
  await page.fill('input[type="email"]', 'demo@bebelu.com');
  await page.fill('input[type="password"]', 'DemoPassword123!');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
  
  // Check if empty state
  const emptyState = page.locator('text=Bine ai venit');
  if (await emptyState.isVisible()) {
    console.log('✅ Empty state visible');
    await page.waitForTimeout(2000);
  }

  // AFTER: Show app with demo data
  console.log('📹 AFTER: Populated app state');
  
  // Add child
  await page.click('button:has-text("Adaugă copil")');
  await page.waitForTimeout(800);
  await page.fill('input', 'Demo Child');
  await page.click('button:has-text("👦 Băiat")');
  await page.fill('input[type="date"]', '2023-06-15');
  await page.click('button:has-text("Salvează")');
  await page.waitForTimeout(2000);

  // Add some measurements
  const child = page.locator('[role="button"]').filter({ hasText: /👦/ }).first();
  await child.click();
  await page.waitForTimeout(800);
  
  await page.click('button:has-text("Măsurări")');
  await page.waitForURL('/measurements');
  await page.waitForTimeout(2000);

  // Show populated state
  console.log('✅ After state visible');
  await page.waitForTimeout(2000);
});
```

### Example 3: Interaction Demo - "Deep Dive into One Feature"

```typescript
test('feeding-deep-dive', async ({ page }) => {
  // Full walkthrough of feeding feature
  
  await page.goto('http://localhost:4200/login');
  await page.fill('input[type="email"]', 'demo@bebelu.com');
  await page.fill('input[type="password"]', 'DemoPassword123!');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
  await page.waitForTimeout(2000);

  // Navigate to feeding
  const childCard = page.locator('[role="button"]').filter({ hasText: /👦|👧/ }).first();
  await childCard.click();
  await page.waitForTimeout(800);
  
  await page.click('button:has-text("Hrănire")');
  await page.waitForURL('/feeding');
  await page.waitForTimeout(2000);

  // Section 1: Show current day progress
  await page.evaluate(() => {
    document.querySelector('[class*="progress"]')?.scrollIntoView();
  });
  await page.waitForTimeout(1500);

  // Section 2: Show history
  await page.evaluate(() => window.scrollBy(0, 400));
  await page.waitForTimeout(1500);

  // Section 3: Add new feeding entry
  const addButton = page.locator('[role="button"]:has-text("+")').last();
  await addButton.click();
  await page.waitForTimeout(1000);

  // Fill feeding form
  await page.click('button:has-text("🍼 Lapte Formula")');
  await page.waitForTimeout(500);

  await page.fill('input[placeholder*="ml"]', '120');
  await page.waitForTimeout(300);

  // Save
  await page.click('button:has-text("Salvează")');
  await page.waitForTimeout(1500);

  // Show updated data
  await page.waitForTimeout(1000);
});
```

## Production-Ready Commands

### Generate All Videos with Metadata

```bash
#!/bin/bash
# Ultimate demo generation script

OUTPUT_DIR="e2e/videos"
METADATA_FILE="$OUTPUT_DIR/metadata.json"

echo '{}' > $METADATA_FILE

npx playwright test e2e/playwright/demo-videos.spec.ts --reporter=json > results.json

# Extract test results and create metadata
jq -r '.suites[0].tests[] | "\(.title): \(.duration)ms"' results.json | while read line; do
    echo "Generated: $line"
done
```

### Create Marketing Compilation Video

```bash
# Concatenate multiple videos into one marketing video
ffmpeg -f concat -safe 0 -i <(
  echo "file '1-intro-and-login.mp4'"
  echo "file '2-add-child-modal.mp4'"
  echo "file '3-vaccinations-timeline.mp4'"
) -c copy marketing-compilation.mp4
```

### Create Platform-Specific Versions

```powershell
$videos = Get-ChildItem "e2e/videos/*.mp4"

foreach ($video in $videos) {
    $base = $video.BaseName
    
    # YouTube (1080p)
    ffmpeg -i $video.FullName -vf scale=1920:1080 -c:v libx264 -preset slow -crf 18 "youtube/$base-1080p.mp4" -y
    
    # TikTok (vertical)
    ffmpeg -i $video.FullName -vf "scale=720:1280" -c:v libx264 -preset fast -crf 23 "tiktok/$base-vertical.mp4" -y
    
    # Instagram (square)
    ffmpeg -i $video.FullName -vf "scale=1080:1080" -c:v libx264 -preset fast -crf 23 "instagram/$base-square.mp4" -y
    
    # Web (compressed)
    ffmpeg -i $video.FullName -vf scale=1280:720 -c:v libx264 -crf 28 -preset fast "web/$base.mp4" -y
}
```

## Advanced Video Effects

### Zoom & Pan Effect

```bash
# Ken Burns effect (slow zoom in)
ffmpeg -i video.mp4 -vf "scale=1280:720,fps=30,zoompan=z='min(zoom+0.0015,1.5)':d=25:x='if(gte(zoom\,1.5),x+0.5,x)':y='if(gte(zoom\,1.5),y+0.5,y)'" output.mp4
```

### Slow Motion with Music Sync

```bash
# 0.5x speed (slow motion)
ffmpeg -i video.mp4 -filter:v "setpts=2*PTS" \
  -i music.mp3 \
  -c:v libx264 -preset fast \
  -c:a aac \
  -shortest output.mp4
```

### Picture-in-Picture Effect

```bash
# Show two videos side by side
ffmpeg -i main.mp4 -i secondary.mp4 \
  -filter_complex "[0:v]scale=960:720[main]; [1:v]scale=320:240[secondary]; [main][secondary]overlay=x=960:y=480" \
  output.mp4
```

## Performance Testing

### Measure Video Quality

```bash
# Check if video meets YouTube standards
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,codec_name,r_frame_rate -of csv=p=0 video.mp4

# Expected for YouTube:
# 1920,1080,h264,30
```

### Check Audio Quality

```bash
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels -of csv=p=0 video.mp4

# Expected:
# aac,48000,2
```

## Automation Scripts

### Daily Auto-Record

```powershell
# Create scheduled task to auto-record demos
$TaskName = "BebelulMeuDailyDemos"
$Action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -File C:\path\to\generate-demos.ps1"
$Trigger = New-ScheduledTaskTrigger -Daily -At "02:00 AM"
$Principal = New-ScheduledTaskPrincipal -UserId "SYSTEM"

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Principal $Principal

Write-Host "✅ Task scheduled: $TaskName"
Write-Host "Runs daily at 2:00 AM"
```

### Upload to YouTube

```bash
#!/bin/bash
# Requires YouTube CLI or API setup

for video in e2e/videos/*.mp4; do
    title=$(basename "$video" .mp4)
    description="Bebelul Meu - Feature Demo: $title"
    
    # Using youtube-dl or similar tool
    youtube-upload \
        --title="$title" \
        --description="$description" \
        --category="Education" \
        --default-language="en" \
        --default-audio-language="en" \
        "$video"
done
```

## Quality Assurance

### Video Validation Checklist

```powershell
function Test-VideoQuality {
    param([string]$VideoPath)
    
    Write-Host "🔍 Testing: $(Split-Path $VideoPath -Leaf)"
    
    # Check duration (should be > 30 seconds)
    $duration = ffprobe -v error -show_entries format=duration -of csv=p=0 $VideoPath
    Write-Host "⏱️  Duration: ${duration}s"
    
    # Check resolution
    $info = ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $VideoPath
    Write-Host "📐 Resolution: $info"
    
    # Check file size
    $size = (Get-Item $VideoPath).Length / 1MB
    Write-Host "💾 File size: $([math]::Round($size, 2))MB"
    
    # Validation
    if ([double]$duration -gt 30) { Write-Host "✅ Duration OK" }
    if ($size -lt 500) { Write-Host "✅ File size OK" }
    if ($info -match "1280|1920|720") { Write-Host "✅ Resolution OK" }
}

Test-VideoQuality "e2e/videos/1-intro-and-login.mp4"
```

## Streaming & Live

### Stream Recording to YouTube Live

```bash
# Start streaming directly from browser to YouTube
ffmpeg -f dshow -i "screen-capture-recorder" \
  -f dshow -i "Microphone" \
  -c:v libx264 -preset ultrafast -crf 28 \
  -c:a aac \
  -f flv "rtmp://a.rtmp.youtube.com/live2/YOUR_STREAM_KEY"
```

---

**These examples should cover most advanced use cases!** 🚀

Need more? Check the main guides or Playwright/FFmpeg documentation.
