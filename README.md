# IRLGamers

Svensk filmsajt för [irlgamers.se](https://irlgamers.se). Besökare kan bläddra bland filmer, skapa konto och titta i spelaren efter inloggning. Endast administratörer kan lägga till, redigera och ta bort filmer.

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

Bygget fungerar även om `DATABASE_URL` saknas. Då visas ett vänligt meddelande i stället för katalogen.

## Så blir ägaren administratör

1. Sätt `ADMIN_SETUP_CODE` i Vercel (Production och Preview) till en lång slumpmässig kod.
2. Skapa ett konto på sajten med `oskarjonsson@irlgamers.se`.
3. Logga in och öppna `/admin`.
4. Ange installationskoden. Rollen sparas i databasen.

Att registrera sig med ägaradressen ger **inte** admin automatiskt. En främling kan alltså inte bli administratör bara genom att hinna skapa kontot först. Utan koden stannar kontot som vanlig användare.

## Vercel

1. Koppla Neon Postgres så att `DATABASE_URL` finns.
2. Lägg till `AUTH_SECRET` och `ADMIN_SETUP_CODE`.
3. Valfritt: skapa en **publik** Blob-store och koppla den så att `BLOB_READ_WRITE_TOKEN` finns. Klientuppladdning kräver read-write-token.
4. Deploya. Hobby-planen räcker.

Videoadresser kan vara MP4, WebM eller HLS (`.m3u8`). HLS-värdar måste tillåta uppspelning från sajtens origin (CORS) i webbläsare som använder hls.js.

## Skript

```bash
npm run dev
npm run lint
npm run build
```
