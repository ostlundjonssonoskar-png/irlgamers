# IRLGamers

Svensk livesajt för [irlgamers.se](https://www.irlgamers.se). Besökare kan titta gratis på livesändningar. Konto behövs för chatt, för att följa kanaler och för att sända. Administratörer kan moderera kanaler, stoppa sändningar och hantera kategorier.

Film katalogen, filmuppspelning och filmhantering är borttagna från gränssnittet. Befintliga filmtabeller och lagrad data raderas inte.

## Kom igång lokalt

```bash
npm install
cp .env.example .env.local
```

Fyll i `.env.local` och starta sedan:

```bash
npm run dev
```

Öppna [http://localhost:3000](http://localhost:3000).

Tabellerna skapas automatiskt vid första anropet mot databasen. Ingen manuell migrering behövs.

För lokal livesändning, starta `livekit-server --dev` och sätt `LIVEKIT_URL`, `LIVEKIT_API_KEY` och `LIVEKIT_API_SECRET` i `.env.local`.

## Miljövariabler

| Variabel | Krävs | Beskrivning |
| --- | --- | --- |
| `DATABASE_URL` | Ja, i drift | Postgres-anslutning. På Vercel: Neon, gärna poolad URL. |
| `AUTH_SECRET` | Ja, i drift | Hemlighet för signerade httpOnly-sessionscookies. |
| `ADMIN_SETUP_CODE` | Ja, för att bli admin | Engångskod som ägaren anger efter inloggning. |
| `STRIPE_SECRET_KEY` | För befintliga prenumerationer | Behålls så att den som redan prenumererar kan hantera eller avsluta planen. |
| `STRIPE_WEBHOOK_SECRET` | För Stripe-webhook | Signeringshemlighet för `POST /api/stripe/webhook`. |
| `RESEND_API_KEY` | För glömt lösenord | Saknas den kraschar sidan inte. |
| `EMAIL_FROM` | Nej | Avsändare för återställningsmejl. |
| `SITE_URL` | Nej | Fast sajtadress för länkar i återställningsmejl. |
| `LIVEKIT_URL` | För livesändning | LiveKit-adress, till exempel `wss://<projekt>.livekit.cloud`. |
| `LIVEKIT_API_KEY` | För livesändning | LiveKit API-nyckel. Stannar på servern. |
| `LIVEKIT_API_SECRET` | För livesändning | LiveKit API-hemlighet. Stannar på servern. |
| `STREAM_AUTH_SECRET` | Nej | Tidigare HMAC-hemlighet för OBS-nycklar. |
| `MUX_TOKEN_ID` | För Mux-sändning | Mux Video token-id. Stannar på servern. |
| `MUX_TOKEN_SECRET` | För Mux-sändning | Mux Video token-hemlighet. Stannar på servern. |

Bygget fungerar även om databas-, Stripe- eller mediaservervariabler saknas. Utan nåbar HLS-spellista visas att ingen sänder.

## Mediaserver

Webbläsare och tittare använder LiveKit. Sajten skapar kortlivade tokens på servern. Bara kanalägaren får en token som kan publicera. Tittare, även utloggade, får en token som bara kan ta emot. OBS och Android kan sända med RTMPS till den befintliga mediaservern.

När `MUX_TOKEN_ID` och `MUX_TOKEN_SECRET` är satta skapar studion en Mux Live Stream per kanal. OBS och PS5 använder då `rtmps://global-live.mux.com:443/app` och kanalens Mux-streamingnyckel. Samma kanal kan också sända med SRT till `srt://global-live.mux.com:6001`. Stream ID är streamingnyckeln och lösenfrasen hämtas från Mux-fältet `srt_passphrase`. I OBS klistras hela adressen `srt://global-live.mux.com:6001?streamid={stream_key}&passphrase={srt_passphrase}` in som server, och streamingnyckeln lämnas tom. Tittare ser sändningen i Mux-spelaren `https://player.mux.com/{PLAYBACK_ID}`.

Utan Mux-tokens använder OBS och PS5 tjänsten Anpassad (Custom) med RTMPS-servern `rtmps://ingest.irlgamers.se:1936/live` och kontots egen streamingnyckel.

MediaMTX måste anropa `https://irlgamers.vercel.app/api/streams/auth` när någon publicerar. `www.irlgamers.se` går via Cloudflare och kan svara maskinanrop med en webbläsarkontroll, så RTMPS nekas även med rätt nyckel. En ändring i repot uppdaterar inte den körande servern. Sätt `authHTTPAddress` i `/etc/mediamtx/mediamtx.yml` och ladda om MediaMTX.

Registrera webhook-adressen `https://www.irlgamers.se/api/livekit/webhook` i LiveKit så att live-status uppdateras när en sändare kopplar ner. Sajten frågar också LiveKit när sidor visas, så status stämmer även innan webhooken är registrerad.

## Appar

Telefoner kan installera sajten från `/installera`. Android TV-appen laddas ner från `/tv`. Signering beskrivs i `android-tv/SIGNING.md`. Privata nycklar ska inte checkas in.

## Befintliga prenumerationer

`/prenumeration` finns kvar för den som redan har en Stripe-prenumeration. Sidan syns inte i huvudmenyn och nya prenumerationer marknadsförs inte. Livesändningar kräver ingen prenumeration.

## Så blir ägaren administratör

1. Sätt `ADMIN_SETUP_CODE` i Vercel.
2. Skapa ett konto med `oskarjonsson@irlgamers.se`.
3. Logga in och öppna `/admin`.
4. Ange installationskoden.

## Skript

```bash
npm run dev
npm run lint
npm run build
```
