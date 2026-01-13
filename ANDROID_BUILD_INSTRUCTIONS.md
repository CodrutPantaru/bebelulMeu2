# Android Native Build Guide - Bebelul Meu

## ✅ Ce s-a finalizat:

1. ✅ Instalat Capacitor Core și CLI
2. ✅ Instalat Capacitor Android
3. ✅ Inițializat proiectul Capacitor cu app ID: `com.bebelulmeu`
4. ✅ Creat directoare Android native în `./android`
5. ✅ Buildat aplicația Angular (output: `dist/bebelulMeu2/browser`)
6. ✅ Configurat `capacitor.config.ts` cu calea corectă
7. ✅ Sincronizat web assets cu proiectul Android

## 📱 Următorii Pași:

### Opțiunea 1: Build din Android Studio (Recomandat)

1. **Deschide Android Studio:**
   ```bash
   cd e:\bebelulMeu\bebelulMeu2\android
   ```
   Sau file → open → selectează folder `e:\bebelulMeu\bebelulMeu2\android`

2. **Asteaptă ca Gradle să se sincronizeze** (poate dura 2-5 minute)

3. **Build APK-ul:**
   - Menu: Build → Build Bundle(s)/APK(s) → Build APK(s)
   - Sau: Build → Build Bundle(s)/APK(s) → Build Bundles (pentru Play Store)

4. **APK-ul gata va fi în:**
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

5. **Pentru release APK:**
   - Build → Build Bundle(s)/APK(s) → Build APK(s) (Release)
   - Sau folosește Gradle din command line (vezi mai jos)

### Opțiunea 2: Build din Command Line (Gradle)

```bash
cd e:\bebelulMeu\bebelulMeu2\android
# Debug APK
./gradlew assembleDebug

# Release APK (necesită configurare semnatură)
./gradlew assembleRelease
```

APK-ul debug va fi în: `app/build/outputs/apk/debug/app-debug.apk`

### Opțiunea 3: Build cu Capacitor CLI (AutomAT)

```bash
cd e:\bebelulMeu\bebelulMeu2
# Builduiește și gatherează web assets
npm run build
npx cap sync android

# Apoi merge la Android Studio sau Gradle
```

## 🔧 Modificări necesare (opțional):

### 1. Schimbă Icon Aplicației
- Mergi în: `android/app/src/main/res/`
- Inlocuiește imagini din folderele `mipmap-*`
- Imagini recomandate: 192x192px+

### 2. Schimbă Splash Screen
- Mergi în: `android/app/src/main/res/drawable/`
- Modifica `splash.xml` cu branding-ul tău

### 3. Configurare Semnatură (Pentru Release/Play Store)

Creeaza `android/app/signing-config.properties`:
```properties
RELEASE_STORE_FILE=path/to/your/keystore.jks
RELEASE_STORE_PASSWORD=your_password
RELEASE_KEY_ALIAS=your_alias
RELEASE_KEY_PASSWORD=your_key_password
```

## 📦 Instalare pe Device/Emulator

```bash
# Instalează debug APK pe device conectat
cd e:\bebelulMeu\bebelulMeu2\android
./gradlew installDebug

# Sau din Android Studio:
# Selectează device → Run 'app'
```

## 🎯 Publicare pe Google Play Store

1. Creeaza Release APK/Bundle
2. Mergi pe [Google Play Console](https://play.google.com/console)
3. Creaza o noua aplicație
4. Upload Bundle-ul (`.aab` file)
5. Completeaza detaliile (descriere, screenshots, etc.)
6. Submite pentru review (24-48 ore)

## 📱 Structura Android

```
android/
├── app/
│   ├── src/
│   │   ├── main/
│   │   │   ├── assets/public/  ← Web assets (HTML, CSS, JS)
│   │   │   ├── res/            ← Icons, splash screens
│   │   │   └── AndroidManifest.xml
│   │   └── java/               ← Native Java/Kotlin code
│   └── build.gradle
└── gradle/
```

## ⚙️ Configurare Build (dacă necesară)

Edit `android/app/build.gradle`:

```gradle
android {
    compileSdkVersion 35  // Versiune Android SDK
    
    defaultConfig {
        applicationId "com.bebelulmeu"
        minSdkVersion 24   // Min Android 7.0
        targetSdkVersion 35 // Target Android 15
        versionCode 1
        versionName "1.0.2"
    }
}
```

## 🚀 Flusuri Viitoare

După ce ai APK-ul:

1. **Testare pe device:**
   ```bash
   ./gradlew installDebug
   ```

2. **Updatare în viitor:**
   ```bash
   npm run build
   npx cap sync android
   # Rebuild din Android Studio/Gradle
   ```

3. **Capabilități Native (opțional):**
   - Camera: `npm install @capacitor/camera`
   - Notifications: `npm install @capacitor/local-notifications`
   - Storage: `npm install @capacitor/preferences`

## ✨ Avantaje Native vs PWA

| Feature | Android Native | PWA |
|---------|---|---|
| App Store | ✅ Google Play | ❌ |
| Offline | ✅ Complet | ⚠️ SW limitat |
| Performance | ✅ Rapid | ⚠️ Bun |
| Push Notifications | ✅ Native | ⚠️ Browser dependent |
| Device APIs | ✅ Toți | ⚠️ Limitări |
| Web access | ✅ Browser | ✅ Direct |
| Size | ~50MB | ~344KB |

## 📞 Suport

**Documentație:**
- [Capacitor Android Docs](https://capacitorjs.com/docs/android)
- [Android Studio Docs](https://developer.android.com/studio/intro)

**Comenzi Utile:**
```bash
# Verifica versiuni
cd e:\bebelulMeu\bebelulMeu2\android && ./gradlew --version

# Clean și rebuild
./gradlew clean assemble

# View APK size
./gradlew assembleDebug --info
```

---

**Status:** ✅ Configurat și gata pentru build!

Următorul pas: Deschide `android/` folder în Android Studio și apasă "Build".
