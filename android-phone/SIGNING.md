# Signering av Android-appen

APK:n signeras med en release-nyckel. Nyckeln och lösenorden ska inte ligga i git.

Skapa en nyckel en gång och spara den säkert:

```bash
keytool -genkeypair -v \
  -keystore irlgamers-app-release.jks \
  -alias irlgamers \
  -keyalg RSA -keysize 2048 -validity 10000
```

Bygg en signerad APK:

```bash
export IRLGAMERS_APP_KEYSTORE=/saker/sokvag/irlgamers-app-release.jks
export IRLGAMERS_APP_STORE_PASSWORD=...
export IRLGAMERS_APP_KEY_PASSWORD=...
export IRLGAMERS_APP_KEY_ALIAS=irlgamers
cd android-phone
./gradlew :app:assembleRelease
```

Framtida uppdateringar måste signeras med samma nyckel. Höj `versionCode` i `app/build.gradle` vid varje ny APK.

Lägg den signerade filen på `public/downloads/irlgamers.apk` innan sajten deployas.
