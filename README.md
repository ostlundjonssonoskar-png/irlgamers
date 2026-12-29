# IRLGamers

Svensk filmsajt för [irlgamers.se](https://irlgamers.se). Besökare kan bläddra bland filmer och skapa konto. Uppspelning kräver en aktiv prenumeration. Administratörer kan alltid titta och är de enda som kan lägga till, redigera och ta bort filmer.

Katalogen startar tom. Lägg bara upp material som ni har rätt att visa. Sajten hämtar, bäddar inte in och proxar inte innehåll från streamingtjänster.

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

## Miljövariabler

| Variabel | Krävs | Beskrivning |
| --- | --- | --- |
| `DATABASE_URL` | Ja, i drift | Postgres-anslutning. På Vercel: Neon, gärna poolad URL. |
| `AUTH_SECRET` | Ja, i drift | Hemlighet för signerade httpOnly-sessionscookies. Minst 16 tecken, gärna `openssl rand -base64 32`. |
| `ADMIN_SETUP_CODE` | Ja, för att bli admin | Engångskod som ägaren anger efter inloggning. Hårdkoda den aldrig. |
| `BLOB_READ_WRITE_TOKEN` | Nej | Krävs bara för direktuppladdning av affisch och video till Vercel Blob. Saknas token döljs uppladdningen och URL-fält används i stället. |
| `STRIPE_SECRET_KEY` | Ja, för betalning | Stripe-hemlighet. Saknas den säger plansidan att betalningar inte är tillgängliga ännu. Prenumerationer ges aldrig bort gratis. |
| `STRIPE_WEBHOOK_SECRET` | Ja, för webhook | Signeringshemlighet för `POST /api/stripe/webhook`. |
| `RESEND_API_KEY` | Ja, för glömt lösenord | Resend-nyckel för återställningsmejl. Saknas den kraschar sidan inte; felet loggas på servern. |
| `EMAIL_FROM` | Nej | Avsändare för återställningsmejl. Måste vara en adress på `irlgamers.se`. Standard: `IRLGamers <noreply@irlgamers.se>`. |
| `SITE_URL` | Nej | Fast sajtadress för länkar i återställningsmejl. I produktion används `https://www.irlgamers.se` om variabeln saknas. |

Bygget fungerar även om `DATABASE_URL` eller Stripe-nycklar saknas.

## Prenumerationer

| Plan | Månad | År |
| --- | --- | --- |
| 720p med reklam | 29 kr | 100 kr |
| 1080p reklamfritt | 79 kr | 300 kr |
| 4K reklamfritt | 130 kr | 500 kr |

Betalning sker med Stripe Checkout i prenumerationsläge och SEK. Priserna skapas automatiskt via `lookup_key`, så produkterna behöver inte läggas upp manuellt i Stripe.

När användaren kommer tillbaka från Checkout synkas prenumerationen direkt. Därefter håller webhooken status aktuell.

### Stripe-webhook

Sökväg: `https://<er-domän>/api/stripe/webhook`

Prenumerera på:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`

Användare kan se sin plan, byta plan och avsluta vid periodens slut på `/prenumeration`.

## Så blir ägaren administratör

1. Sätt `ADMIN_SETUP_CODE` i Vercel (Production och Preview) till en lång slumpmässig kod.
2. Skapa ett konto på sajten med `oskarjonsson@irlgamers.se`.
3. Logga in och öppna `/admin`.
4. Ange installationskoden. Rollen sparas i databasen.

Att registrera sig med ägaradressen ger **inte** admin automatiskt. En främling kan alltså inte bli administratör bara genom att hinna skapa kontot först. Utan koden stannar kontot som vanlig användare.

## Vercel

1. Koppla Neon Postgres så att `DATABASE_URL` finns.
2. Lägg till `AUTH_SECRET` och `ADMIN_SETUP_CODE`.
3. Lägg till `STRIPE_SECRET_KEY` och `STRIPE_WEBHOOK_SECRET`, och peka Stripe-webhooken mot `/api/stripe/webhook`.
4. Lägg till `RESEND_API_KEY`. `EMAIL_FROM` kan lämnas tom; då används `IRLGamers <noreply@irlgamers.se>`. Verifiera domänen `irlgamers.se` i Resend.
5. Valfritt: skapa en **publik** Blob-store och koppla den så att `BLOB_READ_WRITE_TOKEN` finns. Klientuppladdning kräver read-write-token.
6. Deploya. Hobby-planen räcker.

Videoadresser kan vara MP4, WebM eller HLS (`.m3u8`). HLS-värdar måste tillåta uppspelning från sajtens origin (CORS) i webbläsare som använder hls.js. HLS begränsas till planens upplösning. För MP4/WebM kan admin ange separata 720p-, 1080p- och 4K-källor.

## Filmsidan `/film`

`/film` är en separat tittarsida med påhittade demotitlar, egen grafik och korta exempelvideor. Befintliga filmsidor under `/film/[id]` är oförändrade och hör till katalogen på startsidan.

Detaljvyer för demokatalogen ligger under `/film/titel/[slug]`, så de krockar inte med de numeriska adresserna `/film/[id]`.

Byt katalog i `lib/stream/catalog.ts`. Där pekar varje titel på affisch, hero-bild och `videoUrl`. Egna filer kan ligga i `public/stream/` eller vara adresser till material ni har rätt att visa.

## Skript

```bash
npm run dev
npm run lint
npm run build
```
