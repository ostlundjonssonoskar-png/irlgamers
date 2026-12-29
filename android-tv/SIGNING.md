# Signering av Android TV-appen

APK:n signeras med en release-nyckel. Nyckeln och lösenorden ska inte ligga i git.

Skapa en nyckel en gång och spara den säkert:

```bash
keytool -genkeypair -v \
  -keystore irlgamers-tv-release.jks \
  -alias irlgamers \
  -keyalg RSA -keysize 2048 -validity 10000
```

Bygg en signerad APK:

```bash
export IRLGAMERS_TV_KEYSTORE=/saker/sokvag/irlgamers-tv-release.jks
export IRLGAMERS_TV_STORE_PASSWORD=...
export IRLGAMERS_TV_KEY_PASSWORD=...
export IRLGAMERS_TV_KEY_ALIAS=irlgamers
cd android-tv
gradle :app:assembleRelease
```

Framtida uppdateringar måste signeras med samma nyckel. Annars kan TV:n inte installera uppdateringen över den befintliga appen. Höj `versionCode` i `app/build.gradle` vid varje ny APK.

Lägg den signerade filen på `public/downloads/irlgamers-tv.apk` innan sajten deployas.
