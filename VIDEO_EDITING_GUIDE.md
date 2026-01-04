# 🎬 Video Editing & Post-Production Guide

## Recommended Tools

### Free Tools
- **DaVinci Resolve** (Professional, free version)
  - Download: https://www.blackmagicdesign.com/products/davinciresolve/
  - Best for: Color correction, transitions, effects
  
- **OBS Studio** (Screen recording, streaming)
  - Download: https://obsproject.com/
  - Best for: Live recording, custom scenes

- **FFmpeg** (Command-line, powerful)
  - Already in this project!
  - Best for: Batch processing, conversions

### Paid Tools (Professional)
- **Adobe Premiere Pro** - Industry standard
- **Final Cut Pro** (Mac) - Professional video editing
- **Vegas Pro** - Great for transitions and effects

## Post-Processing Workflow

### 1. Import Videos

**DaVinci Resolve:**
1. File → Import → Media
2. Select all WebM files
3. Create new project
4. Drag clips to timeline

### 2. Add Intro/Outro

#### Option A: Use DaVinci Resolve
1. File → New Generator → Fusion
2. Right-click → Add Fusion Composition
3. Import Bebelul Meu logo
4. Add text: "Bebelul Meu"
5. Animate with zoom/fade effects
6. Export as MP4

#### Option B: FFmpeg (Automated)
```bash
# Create 3-second intro with logo and text
ffmpeg -f lavfi -i color=c=0x3b82f6:s=1280x720:d=3 \
  -i logo.png \
  -filter_complex "[0][1]overlay=x=(W-w)/2:y=(H-h)/2[v]" \
  -map "[v]" -vf "drawtext=text='Bebelul Meu':fontsize=60:fontcolor=white:x=(w-text_w)/2:y=h-150" \
  -c:v libx264 -preset fast intro.mp4
```

### 3. Add Transitions

**Between clips:**
```bash
# Fade transition between two videos
ffmpeg -i clip1.mp4 -i clip2.mp4 -filter_complex \
  "[0]fade=t=out:st=4:d=1[v0]; \
   [1]fade=t=in:st=0:d=1[v1]; \
   [v0][v1]concat=n=2:v=1:a=0[v]" \
  -map "[v]" output.mp4
```

### 4. Add Music & Sound Effects

**Recommended free audio:**
- Epidemic Sound (trials available)
- Artlist (free for projects)
- YouTube Audio Library (free)
- Pixabay Music (free)

**Add background music:**
```bash
ffmpeg -i video.mp4 -i background_music.mp3 \
  -filter_complex "[0:a][1:a]amerge=inputs=2[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -shortest output.mp4
```

**Adjust music volume:**
```bash
# Make music quieter (0.5 = 50% volume)
ffmpeg -i video.mp4 -i music.mp3 \
  -filter_complex "[1:a]volume=0.5[a1];[0:a][a1]amerge[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -shortest output.mp4
```

### 5. Add Captions/Subtitles

**Create SRT subtitle file:**
```
1
00:00:00,000 --> 00:00:03,000
Bine ai venit în Bebelul Meu

2
00:00:03,000 --> 00:00:06,000
Urmărești vaccinurile și dezvoltarea copilului tău

3
00:00:06,000 --> 00:00:10,000
Creat special pentru părinți
```

**Add to video:**
```bash
ffmpeg -i video.mp4 -vf subtitles=captions.srt output.mp4
```

**Customize subtitle appearance:**
```bash
ffmpeg -i video.mp4 -vf "subtitles=captions.srt:force_style='FontSize=24,FontName=Arial,PrimaryColour=&Hffffff&,OutlineColour=&H000000&,BorderStyle=1,Outline=2,Shadow=2,Alignment=2'" output.mp4
```

### 6. Text Overlays

**Add logo watermark:**
```bash
ffmpeg -i video.mp4 -i logo.png \
  -filter_complex "[0][1]overlay=x=W-w-10:y=10" \
  output.mp4
```

**Add timestamp:**
```bash
ffmpeg -i video.mp4 \
  -vf "drawtext=text='%{strftime\\:%H\\:%M\\:%S}':fontsize=24:fontcolor=white:x=10:y=h-50" \
  output.mp4
```

**Add title text:**
```bash
ffmpeg -i video.mp4 \
  -vf "drawtext=textfile=title.txt:fontsize=40:fontcolor=white:x=(w-text_w)/2:y=50:fontname=Arial" \
  output.mp4
```

### 7. Professional Effects

#### Color Grading
**In DaVinci Resolve:**
1. Go to Color tab
2. Adjust Lift, Gamma, Gain
3. Add LUT for specific look
4. Apply to whole timeline

#### Speed Changes
```bash
# Slow motion (0.5x speed)
ffmpeg -i video.mp4 -filter:v "setpts=2*PTS" output.mp4

# Fast forward (2x speed)
ffmpeg -i video.mp4 -filter:v "setpts=0.5*PTS" output.mp4
```

#### Blur/Pixelate sensitive info
```bash
# Pixelate section (blur rect: x=100 y=100 w=200 h=150)
ffmpeg -i video.mp4 -vf "boxblur=5:5:0:0:2[blur];[blur]crop=200:150:100:100[cropped];[0]overlay=x=100:y=100[out]" -map "[out]" output.mp4
```

### 8. Create Multiple Versions

**For different platforms:**
```bash
# 1. YouTube 1080p
ffmpeg -i master.mp4 -vf scale=1920:1080 -c:v libx264 -crf 18 -preset slow youtube_1080p.mp4

# 2. YouTube 720p
ffmpeg -i master.mp4 -vf scale=1280:720 -c:v libx264 -crf 23 -preset fast youtube_720p.mp4

# 3. TikTok vertical
ffmpeg -i master.mp4 -vf "scale=720:1280,setsar=1:1" -c:v libx264 -crf 23 -preset fast tiktok.mp4

# 4. Instagram square
ffmpeg -i master.mp4 -vf "scale=1080:1080,setsar=1:1" -c:v libx264 -crf 23 -preset fast instagram.mp4

# 5. Facebook (compressed for bandwidth)
ffmpeg -i master.mp4 -vf scale=1280:720 -c:v libx264 -crf 28 -preset fast facebook.mp4
```

### 9. Batch Processing Script

**PowerShell - Add intro/outro to all videos:**
```powershell
$videos = Get-ChildItem "e2e/videos/*.webm"

foreach ($video in $videos) {
    $name = $video.BaseName
    
    # Convert to MP4
    $mp4 = "edited/$name.mp4"
    ffmpeg -i $video.FullName -c:v libx264 -crf 23 -preset fast $mp4 -y
    
    # Add intro/outro (requires pre-made files)
    $final = "final/$name-with-intro.mp4"
    ffmpeg -f concat -safe 0 -i <(echo "file 'intro.mp4'" ; echo "file '$mp4'" ; echo "file 'outro.mp4'") -c copy $final -y
    
    Write-Host "✅ Processed: $name"
}
```

**Bash - Same script:**
```bash
for video in e2e/videos/*.webm; do
    name=$(basename "$video" .webm)
    mp4="edited/$name.mp4"
    
    # Convert to MP4
    ffmpeg -i "$video" -c:v libx264 -crf 23 -preset fast "$mp4" -y
    
    # Add intro/outro
    final="final/$name-with-intro.mp4"
    echo "file 'intro.mp4'" > concat.txt
    echo "file '$mp4'" >> concat.txt
    echo "file 'outro.mp4'" >> concat.txt
    ffmpeg -f concat -safe 0 -i concat.txt -c copy "$final" -y
    
    echo "✅ Processed: $name"
done
```

### 10. Optimize for Upload

```bash
# Get video info
ffprobe -show_format -show_streams video.mp4

# Check file size
ls -lh video.mp4

# Target size: Under 500MB for upload safety
# Use quality settings if too large
ffmpeg -i video.mp4 -c:v libx264 -crf 28 -c:a aac -b:a 128k smaller.mp4
```

## Best Practices

### Video Quality
- **Minimum**: 720p (1280x720)
- **Recommended**: 1080p (1920x1080)
- **High-end**: 4K (3840x2160) - only if needed

### Audio
- Clear, professional voiceover or music
- Background: -18dB to -20dB
- Voiceover: -12dB to -14dB
- Normalize all audio levels

### Captions
- Size: 18-24pt minimum
- Color: High contrast (white on dark background)
- Duration: 3+ seconds per caption
- Language: Original + English

### Call-to-Actions
- Clear website URL: Bebelul.ro
- App store links: iOS/Android
- Social media: Instagram, Facebook
- Email: contact@bebelu.ro

## SEO for Videos

### YouTube Optimization
- Title: "Bebelul Meu - Vaccinări și Dezvoltare Copilului"
- Tags: "vacuum, child health, app, android, ios"
- Description: Include links, timestamps, keywords
- Thumbnail: 1280x720px, bright colors, text overlay

### Video Chapters
```
0:00 - Introduction
0:30 - Login
1:00 - Add Child
2:00 - Vaccinations
3:00 - Measurements
4:30 - Call to Action
```

## Publishing Checklist

- [ ] Video is color-graded
- [ ] Audio levels are normalized
- [ ] Captions added
- [ ] Logo/watermark added
- [ ] Call-to-action clear
- [ ] No typos in text
- [ ] Tested on multiple devices
- [ ] Title and description ready
- [ ] Thumbnail created
- [ ] Metadata (tags, category)
- [ ] Upload scheduled or published

## Advanced: Animated Demo

**Create animated UI walkthrough:**
1. Record original video
2. Add screen recording of code/UI changes
3. Use video composition in DaVinci Resolve
4. Speed up boring parts
5. Slow down important features
6. Add motion graphics

## Resources

- **FFmpeg**: https://ffmpeg.org/
- **DaVinci Resolve**: https://www.blackmagicdesign.com/
- **Free Audio**: https://www.youtube.com/audiolibrary
- **Color Grading**: https://www.filmconvert.com/
- **Font Resources**: https://www.fontsquirrel.com/

---

**Save this workflow for future video projects!** 💾🎬
