#!/bin/bash
# Build script for Bebelul Meu Android App
# Usage: ./build-android.sh debug
#        ./build-android.sh release
#        ./build-android.sh debug --install

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Parameters
BUILD_TYPE=${1:-debug}
INSTALL_DEVICE=false

if [[ "$2" == "--install" ]]; then
    INSTALL_DEVICE=true
fi

# Validate build type
if [[ ! "$BUILD_TYPE" =~ ^(debug|release|bundle)$ ]]; then
    echo -e "${RED}Error: Invalid build type. Use: debug, release, or bundle${NC}"
    exit 1
fi

# Check if in project root
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: Run this script from project root (where package.json is)${NC}"
    exit 1
fi

echo -e "${CYAN}🔨 Bebelul Meu Android Build Script${NC}"
echo -e "${CYAN}======================================${NC}"

# Step 1: Build Angular
echo -e "\n${CYAN}📦 Building Angular application...${NC}"
npm run build
echo -e "${GREEN}✅ Angular build complete${NC}"

# Step 2: Sync with Android
echo -e "\n${CYAN}🔄 Syncing with Android...${NC}"
npx cap sync android
echo -e "${GREEN}✅ Sync complete${NC}"

# Step 3: Build APK/Bundle
echo -e "\n${CYAN}🏗️  Building Android app ($BUILD_TYPE)...${NC}"

BUILD_CMD=""
case $BUILD_TYPE in
    debug)   BUILD_CMD="assembleDebug" ;;
    release) BUILD_CMD="assembleRelease" ;;
    bundle)  BUILD_CMD="bundleRelease" ;;
esac

cd android

if [ "$3" == "--clean" ]; then
    echo -e "${CYAN}Cleaning build...${NC}"
    ./gradlew clean
fi

./gradlew $BUILD_CMD

if [ $? -ne 0 ]; then
    echo -e "${RED}Build failed!${NC}"
    cd ..
    exit 1
fi

echo -e "${GREEN}✅ Android build complete${NC}"

# Show output location
if [ "$BUILD_TYPE" == "bundle" ]; then
    OUTPUT_PATH="app/build/outputs/bundle/release/app-release.aab"
else
    OUTPUT_PATH="app/build/outputs/apk/$BUILD_TYPE/app-$BUILD_TYPE.apk"
fi

if [ -f "$OUTPUT_PATH" ]; then
    SIZE=$(du -h "$OUTPUT_PATH" | cut -f1)
    echo -e "\n${GREEN}📱 APK Location: $OUTPUT_PATH${NC}"
    echo -e "${CYAN}   Size: $SIZE${NC}"
fi

# Step 4: Install on device (optional)
if [ "$INSTALL_DEVICE" = true ]; then
    echo -e "\n${CYAN}📲 Installing on device...${NC}"
    ./gradlew installDebug
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ App installed!${NC}"
    else
        echo -e "${YELLOW}Installation failed. Make sure device is connected via USB.${NC}"
    fi
fi

cd ..

echo -e "\n${GREEN}✨ Done!${NC}"
echo -e "${CYAN}Next steps:${NC}"
echo -e "- Transfer APK to device or upload to Google Play Store"
echo -e "- For testing: adb install -r $OUTPUT_PATH"
echo -e "\n${CYAN}Thanks for using Bebelul Meu! 👶${NC}"
