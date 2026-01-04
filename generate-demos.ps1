# Bebelul Meu - Demo Video Generation Script (Windows)
# Generates presentation clips using Playwright

param(
    [string]$BaseUrl = "http://localhost:4200",
    [string]$OutputDir = "e2e/videos",
    [switch]$Headed = $false
)

Write-Host "Bebelul Meu Demo Video Generator" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Green

# Create output directory
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
    Write-Host "Created output directory: $OutputDir" -ForegroundColor Green
}

# Check if app is running
Write-Host "Checking if app is running on $BaseUrl" -ForegroundColor Blue
try {
    $response = Invoke-WebRequest -Uri $BaseUrl -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
    Write-Host "App is running" -ForegroundColor Green
} catch {
    Write-Host "App not running. Please start with: npm start" -ForegroundColor Yellow
    exit 1
}

# Run Playwright tests
Write-Host "Running demo tests with video recording..." -ForegroundColor Blue

$headedArg = if ($Headed) { "--headed" } else { "" }

# Run professional demo videos (recommended)
Write-Host ""
Write-Host "Running professional demo tests..." -ForegroundColor Cyan
& npx playwright test e2e/playwright/demo-videos-professional.spec.ts `
    $headedArg `
    --project=chromium `
    --workers=1 `
    --timeout=120000 `
    --reporter=list

Write-Host ""
Write-Host "Video generation complete!" -ForegroundColor Green
Write-Host "Videos saved to: $OutputDir" -ForegroundColor Blue
Write-Host ""

# List generated videos
Write-Host "Generated videos:" -ForegroundColor Yellow
Get-ChildItem "$OutputDir/*.webm" -ErrorAction SilentlyContinue | ForEach-Object {
    $sizeMB = [math]::Round($_.Length / 1MB, 2)
    Write-Host "  Video: $($_.Name) ($sizeMB MB)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Video Processing Tips:" -ForegroundColor Yellow
Write-Host "   1. Convert WebM to MP4:" -ForegroundColor Cyan
Write-Host "      ffmpeg -i video.webm -c:v libx264 -crf 23 video.mp4" -ForegroundColor Gray
Write-Host ""
Write-Host "   2. Compress video:" -ForegroundColor Cyan
Write-Host "      ffmpeg -i video.mp4 -c:v libx264 -crf 28 -preset slow compressed.mp4" -ForegroundColor Gray
Write-Host ""
Write-Host "   3. Add custom resolution (720p):" -ForegroundColor Cyan
Write-Host "      ffmpeg -i video.webm -vf scale=1280:720 -c:v libx264 -preset slow video.mp4" -ForegroundColor Gray
Write-Host ""
Write-Host "   4. Cut video segment:" -ForegroundColor Cyan
Write-Host "      ffmpeg -i video.mp4 -ss 00:00:10 -t 00:00:30 -c copy segment.mp4" -ForegroundColor Gray
Write-Host ""
Write-Host "   5. Add background music:" -ForegroundColor Cyan
Write-Host "      ffmpeg -i video.mp4 -i music.mp3 -c:v copy -c:a aac -shortest output.mp4" -ForegroundColor Gray
Write-Host ""

# Ask if user wants to convert videos
$convert = Read-Host "Would you like to convert WebM to MP4 now? (y/n)"
if ($convert -eq 'y') {
    Write-Host "Converting videos..." -ForegroundColor Blue
    Get-ChildItem "$OutputDir/*.webm" | ForEach-Object {
        $inputFile = $_.FullName
        $outputFile = $inputFile -replace '\.webm$', '.mp4'
        Write-Host "Converting: $($_.Name) -> $([System.IO.Path]::GetFileName($outputFile))" -ForegroundColor Gray
        & ffmpeg -i $inputFile -c:v libx264 -crf 23 -preset fast $outputFile -y
    }
    Write-Host "Conversion complete!" -ForegroundColor Green
}

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "   1. Edit videos with your preferred editor (DaVinci Resolve, Adobe Premiere, etc.)" -ForegroundColor Gray
Write-Host "   2. Add captions/subtitles for better engagement" -ForegroundColor Gray
Write-Host "   3. Optimize for social media (different aspect ratios)" -ForegroundColor Gray
Write-Host "   4. Upload to YouTube, TikTok, Instagram Reels" -ForegroundColor Gray
