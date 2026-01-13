# 🎯 Bebelul Meu - Android Native Setup - Commands Cheat Sheet

## ⚡ Quick Commands

```bash
# BUILD ANDROID APP
npm run android:build

# BUILD FOR PLAY STORE (Release)
npm run android:build:release

# BUILD BUNDLE FOR PLAY STORE
npm run android:build:bundle

# OPEN IN ANDROID STUDIO
npm run android:open

# SYNC CHANGES
npm run android:sync
```

---

## 📱 Device Testing

```bash
# Install on connected Android device
cd android
./gradlew installDebug

# Or if using adb directly
adb install -r android/app/build/outputs/apk/debug/app-debug.apk

# View app logs
adb logcat | grep bebelulmeu
```

---

## 🔧 Manual Android Commands

```bash
# Navigate to Android folder
cd android

# Build debug APK
./gradlew assembleDebug

# Build release APK
./gradlew assembleRelease

# Build Bundle (Play Store)
./gradlew bundleRelease

# Clean build
./gradlew clean

# Full rebuild
./gradlew clean build

# Check Gradle version
./gradlew --version
```

---

## 📦 Output Locations

```
# Debug APK
android/app/build/outputs/apk/debug/app-debug.apk

# Release APK
android/app/build/outputs/apk/release/app-release.apk

# Play Store Bundle
android/app/build/outputs/bundle/release/app-release.aab
```

---

## 🔄 Full Build-Test Workflow

```bash
# 1. Make changes in Angular code
# (edit src/app/...)

# 2. Build everything at once
npm run android:build

# 3. Or manually step by step:
npm run build              # Build Angular
npx cap sync android       # Sync to Android
cd android && ./gradlew assembleDebug

# 4. Test on device
adb install -r android/app/build/outputs/apk/debug/app-debug.apk

# 5. View logs
adb logcat | grep bebelulmeu
```

---

## 🚀 Release Workflow

```bash
# 1. Update version in package.json
npm version minor

# 2. Build release APK
npm run android:build:release

# 3. Build bundle for Play Store
npm run android:build:bundle

# 4. Sign APK (if not already signed)
jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 \
  -keystore path/to/keystore.jks \
  app-release.apk alias-name

# 5. Verify signing
jarsigner -verify -verbose -certs app-release.apk

# 6. Upload to Google Play Console
# https://play.google.com/console
```

---

## 🎯 Android Studio Commands

```bash
# Open Android folder in Android Studio
npm run android:open

# From Android Studio:
# 1. Sync Project with Gradle Files (after first open)
# 2. Build → Build APK(s)
# 3. Or Build → Build Bundle(s)/APK(s) → Build Bundle(s)
```

---

## 🔍 Verification Commands

```bash
# Verify Capacitor installation
npm list @capacitor/core @capacitor/android

# Check Capacitor config
cat capacitor.config.ts

# Verify web assets copied
ls android/app/src/main/assets/public/index.html

# Check Android files
ls android/app/src/main/AndroidManifest.xml

# Verify Gradle
cd android && ./gradlew --version
```

---

## 📋 Package.json Scripts

```json
{
  "scripts": {
    "android:build": "powershell -ExecutionPolicy Bypass -File build-android.ps1 -Type debug",
    "android:build:release": "powershell -ExecutionPolicy Bypass -File build-android.ps1 -Type release",
    "android:build:bundle": "powershell -ExecutionPolicy Bypass -File build-android.ps1 -Type bundle",
    "android:sync": "npx cap sync android",
    "android:open": "npx cap open android"
  }
}
```

---

## 💡 Tips & Tricks

### Speed up Gradle builds
```gradle
// In android/gradle.properties
org.gradle.parallel=true
org.gradle.caching=true
org.gradle.workers.max=8
```

### Reduce APK size
```bash
# Enable code shrinking
# In android/app/build.gradle
buildTypes {
    release {
        minifyEnabled true
        shrinkResources true
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
    }
}
```

### Use Gradle Daemon (faster builds)
```bash
cd android
./gradlew --daemon build
```

### View APK contents
```bash
unzip app-debug.apk
ls META-INF/
```

---

## 🆘 Common Issues & Fixes

**Error: "SDK location not found"**
```bash
# Create android/local.properties
echo sdk.dir=C:/Users/YourUsername/AppData/Local/Android/Sdk > android/local.properties
```

**Error: "Gradle could not find method"**
```bash
cd android
./gradlew clean build
```

**Error: "Java version mismatch"**
```bash
# Android Studio requires Java 17+
java -version
# Should show: openjdk version "17.0.0" or higher
```

**APK won't install**
```bash
# Uninstall old version first
adb uninstall com.bebelulmeu

# Then install
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 📊 Build Times (Approximate)

| Type | Time | Size |
|------|------|------|
| Initial debug | 5-10min | 50MB |
| Incremental debug | 1-2min | 50MB |
| Initial release | 10-15min | 35MB |
| Initial bundle | 10-15min | 25MB |

*Times depend on your machine specs*

---

## 🎓 Learn More

```bash
# Capacitor docs
npx cap --version

# Android Gradle docs
cd android && ./gradlew help

# View all available tasks
cd android && ./gradlew tasks
```

---

## ✨ That's It!

You now have:
- ✅ Capacitor Android setup
- ✅ Web assets synced
- ✅ Gradle build system configured
- ✅ npm scripts for easy building
- ✅ Ready to build and deploy

**Next:** Run `npm run android:build` and enjoy! 🚀

---

**Created:** January 13, 2026
**Last Updated:** January 13, 2026
