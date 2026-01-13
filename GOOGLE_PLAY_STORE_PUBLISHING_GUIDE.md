# Ghid Publicare Google Play Store - Bebelu Meu

## ✅ Pasul 1: Configurare Completă (DONE)

### 1.1 Keystore Generat
- ✅ Keystore creat: `android/app/bebelulmeu-release.keystore`
- ✅ Alias: `bebelulmeu`
- ✅ Validitate: 10,000 zile (~27 ani)
- ⚠️ **IMPORTANT**: Salvează parola în loc sigur (password manager)!

### 1.2 Signing Config
- ✅ Fișier `android/keystore.properties` creat
- ✅ Gradle configurat pentru release signing
- ✅ ProGuard rules actualizate pentru obfuscation
- ✅ `.gitignore` actualizat (keystore-ul NU va fi commis)

### 1.3 Build Config
- ✅ `minifyEnabled: true` - code shrinking activat
- ✅ `shrinkResources: true` - resource shrinking activat
- ✅ ProGuard optimizations pentru Capacitor + Supabase

---

## 📋 Pasul 2: Actualizare keystore.properties

**ACȚIUNE NECESARĂ**: Deschide `android/keystore.properties` și înlocuiește:

```properties
storePassword=PAROLA_TA_KEYSTORE
keyPassword=PAROLA_TA_KEY
keyAlias=bebelulmeu
storeFile=app/bebelulmeu-release.keystore
```

---

## 🏗️ Pasul 3: Build Android App Bundle (AAB)

### 3.1 Build AAB pentru Google Play
```powershell
cd "e:\bebelulMeu\bebelulMeu2\android"
.\gradlew.bat bundleRelease
```

**Output**: `android/app/build/outputs/bundle/release/app-release.aab`

### 3.2 Alternativ: Build APK pentru testare
```powershell
.\gradlew.bat assembleRelease
```

**Output**: `android/app/build/outputs/apk/release/app-release.apk`

---

## 📱 Pasul 4: Înainte de Upload - Checklist

### 4.1 Versiune și Metadata
- [ ] **versionCode**: Incrementează la fiecare release (acum: `1`)
- [ ] **versionName**: Version user-friendly (acum: `1.0.0`)
- [ ] **applicationId**: Verificat `com.bebelulmeu`

📝 **Când actualizezi**:
```gradle
// In android/app/build.gradle
defaultConfig {
    versionCode 2  // +1 la fiecare release
    versionName "1.0.1"  // Semantic versioning
}
```

### 4.2 Iconițe și Assets
- [ ] App icon: `android/app/src/main/res/mipmap-*/ic_launcher.png`
- [ ] Feature graphic (1024x500px) pentru Google Play
- [ ] Screenshots (minim 2, recomandat 8):
  - Phone: 16:9 sau 9:16
  - Tablet (opțional): 16:9 sau 16:10

### 4.3 Descriere Store Listing
- [ ] Titlu scurt (max 30 caractere): "Bebelu Meu"
- [ ] Descriere scurtă (max 80 caractere)
- [ ] Descriere completă (max 4000 caractere)
- [ ] Categorie: "Parenting" sau "Health & Fitness"
- [ ] Tag-uri relevante: bebelus, copii, crestere, parenting, sanatate

### 4.4 Privacy și Legal
- [ ] **Privacy Policy URL** (OBLIGATORIU pentru aplicații cu date utilizator)
  - Recomandare: Găzduiește pe `https://bebelulmeu.ro/privacy`
- [ ] **Terms of Service** (opțional dar recomandat)
- [ ] **Data Safety Form** completat în Google Play Console:
  - Ce date colectezi (email, măsurători copil, etc.)
  - Cum le folosești (autentificare, storage, analytics)
  - Dacă sunt criptate (✅ da - Supabase + EncryptionService)
  - Dacă utilizatorul poate șterge datele (✅ da)

### 4.5 Permisiuni Android
Verifică ce permisiuni cere aplicația:
```powershell
cd "e:\bebelulMeu\bebelulMeu2\android"
.\gradlew.bat processReleaseManifest
# Check: app/build/intermediates/merged_manifests/release/AndroidManifest.xml
```

Permisiuni comune necesare:
- ✅ `INTERNET` - pentru Supabase
- ✅ `ACCESS_NETWORK_STATE` - pentru detectare conexiune
- ⚠️ Evită permisiuni invazive (camera, locație) dacă nu sunt esențiale

### 4.6 Testing Final
- [ ] Testează AAB-ul cu Google Play Console (Internal testing track)
- [ ] Verifică toate flow-urile:
  - Sign up / Sign in
  - Adăugare copil
  - Măsurători (înălțime, greutate, perimetru cap)
  - Upgrade la PRO (Stripe web, Google Play billing când e gata)
  - Logout și re-login (verifică persistență Capacitor Preferences)
- [ ] Testează pe dispozitive diferite (telefon, tablet)
- [ ] Testează cu/fără internet (offline mode)

---

## 🚀 Pasul 5: Publicare pe Google Play Store

### 5.1 Creare Cont Google Play Developer
1. Accesează [Google Play Console](https://play.google.com/console)
2. Plătește taxa one-time: **$25 USD**
3. Completează informații developer:
   - Nume: "Bebelu Meu" sau "Pantaru Codrut"
   - Email de contact
   - Website (opțional): `https://bebelulmeu.ro`

### 5.2 Creare Aplicație Nouă
1. Click **"Create app"** în Google Play Console
2. Completează:
   - App name: **Bebelu Meu**
   - Default language: **Romanian**
   - App type: **App**
   - Free or paid: **Free** (cu in-app purchases)
3. Declarations (termeni și condiții Google)

### 5.3 Upload AAB
1. Mergi la **Production** > **Create new release**
2. Upload `app-release.aab` construit mai sus
3. Google Play va genera APK-uri optimizate pentru fiecare dispozitiv
4. Completează Release notes (română):
   ```
   🎉 Lansare inițială Bebelu Meu!
   
   📊 Urmărește creșterea copilului tău cu ușurință
   ✅ Măsurători intuitive (înălțime, greutate, perimetru cap)
   📈 Grafice interactive cu percentile OMS
   🔔 Notificări pentru vaccinuri și control medical
   💾 Stocare securizată în cloud
   📱 Acces de pe orice dispozitiv
   ```

### 5.4 Rollout Strategy
- **Internal testing** (recomandat primul): 100 utilizatori max, instant update
- **Closed testing (Alpha/Beta)**: Pentru tester-i selectați
- **Open testing**: Public, oricine poate testa
- **Production**: Release public oficial

**Recomandare**: Începe cu Internal testing → 1-2 săptămâni → Production

### 5.5 Store Listing Complet
Completează toate secțiunile în Google Play Console:
- **Main store listing**:
  - Short description (80 chars)
  - Full description (4000 chars max)
  - App icon (512x512px)
  - Feature graphic (1024x500px)
  - Screenshots (minim 2-8 pentru phone)
  - Optional: Promo video (YouTube link)

- **Categorization**:
  - App category: **Parenting**
  - Tags: bebelus, copii, parenting, sanatate, crestere
  - Content rating: Fill questionnaire (probabil **PEGI 3** sau **Everyone**)

- **Store settings**:
  - Privacy policy URL (OBLIGATORIU)
  - Developer contact email
  - Developer website (opțional)

- **Data safety**:
  - Ce date colectezi
  - Cum le folosești  
  - Securitate și criptare
  - Opțiuni ștergere date

### 5.6 Review și Publicare
1. Click **"Review release"** în Google Play Console
2. Verifică toate warning-urile și fix-uiește
3. Click **"Start rollout to production"** (sau testing track)
4. Google review: **2-7 zile** (uneori mai rapid)

---

## 🔄 Pasul 6: Update-uri Viitoare

### 6.1 Când publici un update:
1. Incrementează `versionCode` (mandatory!)
2. Actualizează `versionName` (semantic versioning)
3. Build nou AAB: `.\gradlew.bat bundleRelease`
4. Upload în Google Play Console → Create new release
5. Scrie release notes pentru utilizatori

### 6.2 Versioning Semantic
```
1.0.0 → 1.0.1  (bug fixes)
1.0.1 → 1.1.0  (new features)
1.1.0 → 2.0.0  (breaking changes)
```

### 6.3 AAB vs APK
- **AAB (Android App Bundle)**: Format preferat de Google Play
  - Optimizări automate per-device
  - Size mai mic pentru utilizatori
  - Google generează APK-uri optimizate
- **APK**: Pentru distribuție externă (nu pe Google Play)

---

## 🔐 Pasul 7: Google Play Billing (Viitor)

Când ești gata să implementezi plățile in-app:

### 7.1 Activare Google Play Billing
1. Google Play Console → **Monetize** → **In-app products**
2. Link merchant account (Google Payments)
3. Creare subscription products:
   - `bebelulmeu_pro_monthly` - €10/lună
   - `bebelulmeu_pro_quarterly` - €28/3 luni
   - `bebelulmeu_pro_biannual` - €53/6 luni
   - `bebelulmeu_pro_annual` - €100/an

### 7.2 Configurare în Cod
- ✅ `InAppPurchaseService` deja implementat
- ✅ `UpgradeComponent` routing logic gata
- ✅ Edge Function `verify-google-play-purchase` deployed
- ⏳ Trebuie: Google Play service account pentru server-side verification

### 7.3 Testing Billing
- Use test accounts în Google Play Console
- Test purchases nu costă bani reali
- Verifică flow-ul complet: purchase → verification → unlock PRO

---

## 📊 Pasul 8: Post-Launch Monitoring

### 8.1 Google Play Console - Analytics
- **Statistics**: Downloads, installs, uninstalls
- **Ratings & reviews**: Feedback utilizatori
- **Crashes & ANRs**: Erori runtime
- **Pre-launch reports**: Compatibility testing automat Google

### 8.2 Metrics de Success
- Retention rate (% utilizatori care revin)
- Conversion rate (free → PRO)
- Crash-free rate (țintă: >99%)
- Average rating (țintă: >4.0 stele)

---

## ✅ Summary - Pași Rapidi

1. ✅ **DONE**: Keystore + signing config
2. **ACUM**: Editează `android/keystore.properties` cu parolele tale
3. **BUILD**: `.\gradlew.bat bundleRelease`
4. **VERIFY**: Testează AAB pe Internal testing track
5. **PREPARE**: Screenshots, descriere, privacy policy
6. **UPLOAD**: Google Play Console → Production release
7. **WAIT**: Google review (2-7 zile)
8. **LAUNCH**: 🎉 Aplicația e LIVE pe Google Play!

---

## 🆘 Troubleshooting

### Build Erori Comune
- **"Keystore not found"**: Verifică `keystore.properties` paths
- **"Invalid keystore format"**: Re-generează keystore cu keytool
- **"ProGuard errors"**: Check `proguard-rules.pro`, add `-keep` rules
- **"Duplicate classes"**: Dependency conflict, check `build.gradle`

### Google Play Review Rejected
- **Privacy policy missing**: Adaugă URL valid în Store listing
- **Permissions excessive**: Justifică sau elimină permisiuni
- **Content rating wrong**: Re-do content rating questionnaire
- **Crashes on launch**: Test AAB pe multiple dispozitive

---

## 📞 Support
- **Google Play Console Help**: [support.google.com/googleplay/android-developer](https://support.google.com/googleplay/android-developer)
- **Capacitor Docs**: [capacitorjs.com/docs](https://capacitorjs.com/docs)
- **Android Developer**: [developer.android.com](https://developer.android.com)

---

**✨ Succes cu lansarea aplicației Bebelu Meu pe Google Play Store! ✨**
