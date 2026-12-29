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
| `LIVE_PUBLIC_URL` | För uppspelning | Publik HTTPS-adress till mediaservern, till exempel `https://live.irlgamers.se`. |
| `LIVE_WHIP_URL` | Nej | WHIP-adress för sändning från webbläsaren. Standard är `LIVE_PUBLIC_URL`. |
| `LIVE_RTMP_URL` | För OBS | RTMP-server, till exempel `rtmp://live.irlgamers.se:1935`. |
| `MEDIAMTX_API_URL` | För live-status | MediaMTX API, i produktion samma HTTPS-värd som Nginx skyddar med bearer-hemlighet. |
| `MEDIAMTX_API_SECRET` | I produktion | Bearer-hemlighet som Nginx kräver för `/v3/`. |
| `MEDIA_AUTH_SECRET` | Ja, med mediaserver | Hemlighet i MediaMTX auth-URL mot `/api/mediamtx/auth`. |

Bygget fungerar även om databas-, Stripe- eller mediaservervariabler saknas. Utan mediaserver visas att ingen sänder.

## Mediaserver

Vercel kan inte ta emot livevideo. Kör MediaMTX bakom Nginx med TLS på en Linux-VPS, till exempel `live.irlgamers.se`.

1. Peka DNS för `live.irlgamers.se` mot VPS:en.
2. Öppna TCP 80, 443 och 1935 samt UDP 8189.
3. Kör `deploy/setup-media-server.sh` som root med `MEDIA_AUTH_SECRET` och `MEDIAMTX_API_SECRET`.
4. Sätt samma hemligheter och de publika adresserna i Vercel.

Streamnyckeln används bara när någon publicerar. Uppspelningsadresser är `https://live.irlgamers.se/<kanal>/index.m3u8` och innehåller ingen nyckel. MediaMTX frågar sajten via `POST /api/mediamtx/auth` innan publicering eller uppspelning tillåts.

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
