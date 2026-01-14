# Configurare Android pentru Bebelul Meu

Aplicația ta Angular este acum configurată pentru a rula pe Android folosind Capacitor!

## 📱 Cerințe Preliminare

Pentru a construi și rula aplicația Android, ai nevoie de:

1. **Android Studio** (versiunea Arctic Fox sau mai nouă)
   - Descarcă de la: https://developer.android.com/studio
   
2. **Java Development Kit (JDK)** - versiunea 17 sau 21
   - Descarcă de la: https://adoptium.net/
   
3. **Android SDK** (se instalează prin Android Studio)
   - API Level 24 sau mai mare (recomandat: API 33+)

## 🚀 Scripturi Disponibile

### Dezvoltare

```bash
# Construiește aplicația Angular și sincronizează cu Android
npm run android:build

# Doar sincronizare (fără rebuild Angular)
npm run android:sync

# Deschide proiectul în Android Studio
npm run android:open

# Build și rulare pe dispozitiv/emulator
npm run android:run
```

### Producție

```bash
# Generează APK de release
npm run android:release
```

APK-ul generat va fi în: `android/app/build/outputs/apk/release/app-release-unsigned.apk`

## 📋 Pași pentru Prima Rulare

### 1. Configurare Inițială Android Studio

După instalarea Android Studio:

1. Deschide Android Studio
2. Mergi la **Tools > SDK Manager**
3. În tab-ul **SDK Platforms**, instalează:
   - Android 13.0 (API Level 33) sau mai mare
4. În tab-ul **SDK Tools**, instalează:
   - Android SDK Build-Tools
   - Android SDK Command-line Tools
   - Android Emulator
   - Android SDK Platform-Tools

### 2. Configurare Variabile de Mediu

#### Windows:
Adaugă la variabilele de sistem:

```
ANDROID_HOME=C:\Users\[USERNAME]\AppData\Local\Android\Sdk
JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-17.x.x-hotspot
```

Adaugă la PATH:
```
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\tools
%ANDROID_HOME%\tools\bin
%JAVA_HOME%\bin
```

### 3. Build Prima Dată

```bash
# 1. Construiește aplicația Angular
npm run build

# 2. Sincronizează cu Android
npm run android:sync

# 3. Deschide în Android Studio
npm run android:open
```

### 4. Rulare pe Emulator

În Android Studio:

1. Creează un emulator:
   - **Tools > Device Manager**
   - Click pe **Create Device**
   - Alege un dispozitiv (ex: Pixel 7)
   - Alege o imagine de sistem (ex: Android 13)
   - Finalizează configurarea

2. Pornește emulatorul și apasă **Run** (▶️) în Android Studio

SAU folosește comanda:
```bash
npm run android:run
```

### 5. Rulare pe Dispozitiv Fizic

1. Activează **Developer Options** pe telefon:
   - Mergi la Settings > About phone
   - Apasă de 7 ori pe "Build number"

2. Activează **USB Debugging**:
   - Settings > Developer Options > USB Debugging

3. Conectează telefonul la calculator prin USB

4. Rulează aplicația:
```bash
npm run android:run
```

## 🔧 Configurare Avansată

### Iconiță și Splash Screen

Pentru a genera iconițele și splash screen-urile pentru Android:

1. Creează imaginile sursă:
   - **icon.png** - 1024x1024px (pentru iconiță)
   - **splash.png** - 2732x2732px (pentru splash screen)

2. Plasează-le în folderul `resources/`

3. Rulează:
```bash
npx capacitor-assets generate --android
```

### Modificare Package Name și App Name

Editează [capacitor.config.ts](capacitor.config.ts):

```typescript
const config: CapacitorConfig = {
  appId: 'com.bebelulmeu.app', // Package name
  appName: 'Bebelul Meu',      // Numele aplicației
  // ...
};
```

După modificare, sincronizează:
```bash
npm run android:sync
```

### Permisiuni Android

Pentru a adăuga permisiuni (cameră, locație, etc.), editează:
`android/app/src/main/AndroidManifest.xml`

Exemplu:
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

## 📦 Generare APK pentru Distribuție

### APK de Debug (pentru testare)

```bash
npm run android:build
# APK în: android/app/build/outputs/apk/debug/app-debug.apk
```

### APK/AAB Semnat (pentru Google Play)

#### 1. Creează un Keystore

```bash
keytool -genkey -v -keystore bebelul-meu.keystore -alias bebelulmeu -keyalg RSA -keysize 2048 -validity 10000
```

#### 2. Configurează Gradle

Creează `android/keystore.properties`:
```
storeFile=../bebelul-meu.keystore
storePassword=PAROLA_TA
keyAlias=bebelulmeu
keyPassword=PAROLA_TA
```

#### 3. Modifică `android/app/build.gradle`

Adaugă înainte de `android {`:
```gradle
def keystorePropertiesFile = rootProject.file("keystore.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
```

În secțiunea `android`:
```gradle
signingConfigs {
    release {
        if (keystorePropertiesFile.exists()) {
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
            storeFile file(keystoreProperties['storeFile'])
            storePassword keystoreProperties['storePassword']
        }
    }
}
buildTypes {
    release {
        signingConfig signingConfigs.release
        minifyEnabled false
        proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
    }
}
```

#### 4. Generează APK Semnat

```bash
npm run android:release
```

APK semnat în: `android/app/build/outputs/apk/release/app-release.apk`

#### 5. Pentru Google Play (AAB)

```bash
cd android
./gradlew bundleRelease
```

AAB în: `android/app/build/outputs/bundle/release/app-release.aab`

## 🐛 Troubleshooting

### Eroare: "Could not determine the dependencies"

```bash
cd android
./gradlew clean
cd ..
npm run android:sync
```

### Aplicația nu se actualizează

```bash
# Șterge cache-ul
npm run android:sync
cd android
./gradlew clean
cd ..
npm run android:build
```

### Eroare Java/Gradle

Verifică versiunea JDK:
```bash
java -version
```

Trebuie să fie JDK 17 sau 21. Dacă ai JDK 17 și primești eroarea "invalid source release: 21", configurația este deja setată corect în [android/build.gradle](android/build.gradle) și [android/gradle.properties](android/gradle.properties).

Dacă problema persistă:
```bash
cd android
.\gradlew clean --stop
cd ..
npm run android:sync
```

### Eroare Live Reload

Pentru live reload în timpul dezvoltării:

1. Găsește IP-ul calculatorului tău:
```bash
ipconfig
```

2. Editează [capacitor.config.ts](capacitor.config.ts):
```typescript
server: {
  url: 'http://192.168.x.x:4200', // IP-ul tău
  cleartext: true
}
```

3. Rulează:
```bash
npm start  # într-un terminal
npm run android:sync && npm run android:run  # în alt terminal
```

## 📱 Testare și Debug

### Chrome DevTools

1. Deschide Chrome
2. Navighează la `chrome://inspect`
3. Selectează dispozitivul Android conectat
4. Click pe **inspect** pentru a vedea consolă și debug

### Logcat (Android Studio)

În Android Studio:
- **View > Tool Windows > Logcat**
- Filtrează după `chromium` sau `console` pentru a vedea logurile JavaScript

## 🎨 Optimizări pentru Notch și Safe Area

Aplicația folosește `viewport-fit=cover` pentru a se adapta la dispozitivele cu notch. Modificări incluse:

1. **[index.html](src/index.html)** - Metadate actualizate cu `viewport-fit=cover` și `interactive-widget=resizes-content`
2. **[styles.css](src/styles.css)** - Padding aplicat cu `env(safe-area-inset-*)`
3. **[app.html](src/app/app.html)** - Layout rezistent la viewport
4. **[capacitor.service.ts](src/app/core/capacitor.service.ts)** - Configurare Capacitor, StatusBar și Keyboard pentru Android

Serviciul Capacitor gestionează:
- Status bar cu culoarea temei (albastru #3b82f6)
- Overlay WebView pentru a folosi spațiul complet
- Configurare tastaturii pentru redimensionare nativă
- Safe area CSS variables

1. **Testează pe dispozitive fizice** - diferite versiuni Android
2. **Optimizează performanța** - reduce dimensiunea APK-ului
3. **Adaugă plugin-uri Capacitor** dacă ai nevoie (cameră, notificări push, etc.)
4. **Configurează CI/CD** pentru build-uri automate
5. **Pregătește pentru Google Play Store**

## 📚 Resurse Utile

- [Documentație Capacitor](https://capacitorjs.com/docs)
- [Plugin-uri Capacitor](https://capacitorjs.com/docs/plugins)
- [Ghid Android Studio](https://developer.android.com/studio/intro)
- [Google Play Console](https://play.google.com/console)

## 🎉 Felicitări!

Aplicația ta "Bebelul Meu" este acum configurată pentru Android! 🎊
