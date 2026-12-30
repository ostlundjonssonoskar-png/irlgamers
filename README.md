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

För lokal livesändning, starta MediaMTX med `deploy/mediamtx.local.yml` och sätt de lokala mediavariablerna i `.env.local`.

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
| `LIVE_PUBLIC_URL` | För uppspelning | Publik HTTPS-adress till mediaservern. Standard är `https://stream.irlgamers.se`. |
| `LIVE_WHIP_URL` | Nej | WHIP-bas för sändning från webbläsaren. Standard är `https://stream.irlgamers.se/webrtc`. WHIP-adressen blir `/webrtc/live/<kanal-id>/whip`. |
| `LIVE_RTMP_URL` | För OBS | RTMPS-server, till exempel `rtmps://ingest.irlgamers.se:1936/live`. |
| `MEDIAMTX_API_URL` | Nej | MediaMTX API. När den saknas avgör sajten live-status genom den publika HLS-spellistan. |
| `MEDIAMTX_API_SECRET` | Om API:t är skyddat | Bearer-hemlighet som Nginx kräver för `/v3/`. |
| `STREAM_AUTH_SECRET` | Ja, för streamnycklar | HMAC-hemlighet för OBS-nycklar. Kan ersättas av `AUTH_SECRET` om den är minst 32 tecken. |

Bygget fungerar även om databas-, Stripe- eller mediaservervariabler saknas. Utan nåbar HLS-spellista visas att ingen sänder.

## Mediaserver

Vercel kan inte ta emot livevideo. Den befintliga MediaMTX-servern körs på `ingest.irlgamers.se` och `stream.irlgamers.se`.

OBS-server: `rtmps://ingest.irlgamers.se:1936/live`

Streamingnyckel: `<kanal-id>?token=<hmac>`

Uppspelning sker direkt från webbläsaren mot `https://stream.irlgamers.se/live/<kanal-id>/index.m3u8`, utan streamnyckel och utan att videon går via Vercel.

MediaMTX svarar först med en omdirigering till `?cookieCheck=1`. Spelaren följer den omdirigeringen utan cookies. Servern behöver därför inte skicka `Access-Control-Allow-Credentials`. `Access-Control-Allow-Origin` måste tillåta sajtens origin, till exempel `https://www.irlgamers.se`. Om uppspelning senare kräver cookien måste Nginx lägga till både `Access-Control-Allow-Credentials: true` och en exakt origin, inte `*`.

MediaMTX ska anropa `POST https://www.irlgamers.se/api/streams/auth` vid publicering.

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
