#!/bin/bash

# Bebelul Meu - Demo Video Generation Script
# Generates presentation clips using Playwright

set -e

echo "🎬 Bebelul Meu Demo Video Generator"
echo "===================================="

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
BASE_URL="${BASE_URL:=http://localhost:4200}"
OUTPUT_DIR="e2e/videos"

# Check if app is running
echo -e "${BLUE}🔍 Checking if app is running on $BASE_URL${NC}"
if ! curl -s "$BASE_URL" > /dev/null; then
  echo -e "${YELLOW}⚠️  App not running. Starting with: npm start${NC}"
  npm start &
  sleep 10
fi

# Create output directory
mkdir -p "$OUTPUT_DIR"
echo -e "${GREEN}📁 Output directory: $OUTPUT_DIR${NC}"

# Run Playwright tests with video recording
echo -e "${BLUE}🎥 Running professional demo tests with video recording...${NC}"
npx playwright test e2e/playwright/demo-videos-professional.spec.ts \
  --headed \
  --project=chromium \
  --workers=1 \
  --timeout=120000

echo ""
echo -e "${GREEN}✅ Video generation complete!${NC}"
echo -e "${BLUE}📹 Videos saved to: $OUTPUT_DIR${NC}"
echo ""
echo "📊 Generated videos:"
ls -lah "$OUTPUT_DIR"/*.webm 2>/dev/null || echo "No videos found"

echo ""
echo -e "${YELLOW}💡 Tips:${NC}"
echo "   1. Convert WebM to MP4: ffmpeg -i video.webm -c:v libx264 video.mp4"
echo "   2. Compress video: ffmpeg -i video.mp4 -crf 23 compressed.mp4"
echo "   3. Add subtitles: ffmpeg -i video.mp4 -vf subtitles=subs.srt output.mp4"
echo ""
