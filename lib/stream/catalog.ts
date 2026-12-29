/**
 * Demokatalog för /film.
 *
 * Byt ut posterna mot egna eller licensierade titlar genom att ändra
 * texter, bildsökvägar och videoUrl. Videor kan ligga i /public/stream/video
 * eller peka på en egen MP4/WebM/HLS-adress som ni har rätt att visa.
 *
 * Befintliga filmsidor under /film/[id] använder den här filen inte.
 */

export type StreamKind = "film" | "serie";

export type StreamEpisode = {
  id: string;
  season: number;
  episode: number;
  title: string;
  description: string;
  durationLabel: string;
  videoUrl: string;
};

export type StreamSeason = {
  season: number;
  episodes: StreamEpisode[];
};

export type StreamTitle = {
  id: string;
  slug: string;
  kind: StreamKind;
  title: string;
  genre: string;
  year: number;
  description: string;
  posterUrl: string;
  heroUrl: string;
  videoUrl?: string;
  seasons?: StreamSeason[];
  featured?: boolean;
};

function art(slug: string) {
  return {
    posterUrl: `/stream/art/${slug}-card.svg`,
    heroUrl: `/stream/art/${slug}-hero.svg`,
  };
}

function seriesSeasons(
  slug: string,
  episodeTitles: [string, string, string, string],
  descriptions: [string, string, string, string],
): StreamSeason[] {
  const ids = [
    `${slug}-s1e1`,
    `${slug}-s1e2`,
    `${slug}-s2e1`,
    `${slug}-s2e2`,
  ] as const;

  return [
    {
      season: 1,
      episodes: [
        {
          id: ids[0],
          season: 1,
          episode: 1,
          title: episodeTitles[0],
          description: descriptions[0],
          durationLabel: "8 sek",
          videoUrl: `/stream/video/${ids[0]}.mp4`,
        },
        {
          id: ids[1],
          season: 1,
          episode: 2,
          title: episodeTitles[1],
          description: descriptions[1],
          durationLabel: "8 sek",
          videoUrl: `/stream/video/${ids[1]}.mp4`,
        },
      ],
    },
    {
      season: 2,
      episodes: [
        {
          id: ids[2],
          season: 2,
          episode: 1,
          title: episodeTitles[2],
          description: descriptions[2],
          durationLabel: "8 sek",
          videoUrl: `/stream/video/${ids[2]}.mp4`,
        },
        {
          id: ids[3],
          season: 2,
          episode: 2,
          title: episodeTitles[3],
          description: descriptions[3],
          durationLabel: "8 sek",
          videoUrl: `/stream/video/${ids[3]}.mp4`,
        },
      ],
    },
  ];
}

export const STREAM_CATALOG: StreamTitle[] = [
  {
    id: "norrskensjagarna",
    slug: "norrskensjagarna",
    kind: "film",
    title: "Norrskensjägarna",
    genre: "Äventyr",
    year: 2024,
    description:
      "Tre syskon följer ett norrsken som rör sig mot fel håll. Spåret leder över frusna myrar, övergivna fjällstationer och en karta som bara syns i mörker.",
    ...art("norrskensjagarna"),
    videoUrl: "/stream/video/norrskensjagarna.mp4",
    featured: true,
  },
  {
    id: "stalstaden",
    slug: "stalstaden",
    kind: "film",
    title: "Stålstaden",
    genre: "Action",
    year: 2023,
    description:
      "En nattarbetare i hamnen råkar höra fel samtal. Innan gryningen måste hon ta sig genom Stålstaden utan att lita på någon med nyckelbricka.",
    ...art("stalstaden"),
    videoUrl: "/stream/video/stalstaden.mp4",
  },
  {
    id: "midnattsbageriet",
    slug: "midnattsbageriet",
    kind: "film",
    title: "Midnattsbageriet",
    genre: "Komedi",
    year: 2025,
    description:
      "Bagaren Leo bakar bara efter midnatt, och varje limpa råkar lösa ett grannskapsbråk. Problemet är att staden börjar köa redan klockan elva.",
    ...art("midnattsbageriet"),
    videoUrl: "/stream/video/midnattsbageriet.mp4",
  },
  {
    id: "sista-fyren",
    slug: "sista-fyren",
    kind: "film",
    title: "Den sista fyren",
    genre: "Drama",
    year: 2022,
    description:
      "Fyrmästaren Ingrid ska släcka lampan för gott. En storm, en oväntad gäst och ett gammalt brev gör den sista vakten längre än planerat.",
    ...art("sista-fyren"),
    videoUrl: "/stream/video/sista-fyren.mp4",
  },
  {
    id: "pixeljakten",
    slug: "pixeljakten",
    kind: "film",
    title: "Pixeljakten",
    genre: "Science fiction",
    year: 2026,
    description:
      "När stadens nätverk börjar rita om gatorna måste en speltestare skilja på bugg och verklighet innan kartan skriver över henne själv.",
    ...art("pixeljakten"),
    videoUrl: "/stream/video/pixeljakten.mp4",
  },
  {
    id: "skuggor-kajen",
    slug: "skuggor-kajen",
    kind: "film",
    title: "Skuggor över kajen",
    genre: "Thriller",
    year: 2024,
    description:
      "En container utan avsändare dyker upp samma natt som hamnens kameror slocknar. Journalisten Maja följer spåret in bland kranar och tysta lager.",
    ...art("skuggor-kajen"),
    videoUrl: "/stream/video/skuggor-kajen.mp4",
  },
  {
    id: "osterlen-sommar",
    slug: "osterlen-sommar",
    kind: "film",
    title: "Sommar på Österlen",
    genre: "Romantik",
    year: 2021,
    description:
      "Två gamla vänner ärver samma äppelodling och en sommar på sig att bestämma om de ska sälja, stanna eller äntligen säga det de aldrig sa.",
    ...art("osterlen-sommar"),
    videoUrl: "/stream/video/osterlen-sommar.mp4",
  },
  {
    id: "maskinverkstan",
    slug: "maskinverkstan",
    kind: "film",
    title: "Lilla maskinverkstan",
    genre: "Familj",
    year: 2025,
    description:
      "Uppfinnarna Kim och farfar bygger en cykel som kan flyga tre meter. Grannarna vill se den, kommunen vill stoppa den, och hunden vill åka först.",
    ...art("maskinverkstan"),
    videoUrl: "/stream/video/maskinverkstan.mp4",
  },
  {
    id: "nattpasset",
    slug: "nattpasset",
    kind: "serie",
    title: "Nattpasset",
    genre: "Kriminal",
    year: 2024,
    description:
      "Radiovärden Nora tar emot samtal efter midnatt. Ett av dem beskriver ett brott som ännu inte har hänt, och varje avsnitt flyttar klockan närmare.",
    ...art("nattpasset"),
    seasons: seriesSeasons(
      "nattpasset",
      ["Fel nummer", "Tyst frekvens", "Sista sändningen", "Öppen linje"],
      [
        "Nora får ett samtal från en lyssnare som viskar ett datum.",
        "Stationens reservsändare börjar spela upp samtal som aldrig ringts.",
        "Någon inne i huset känner till Noras manus innan hon läst det.",
        "Hela staden lyssnar när nattpasset går ut utan fördröjning.",
      ],
    ),
  },
  {
    id: "kodnamn-bjork",
    slug: "kodnamn-bjork",
    kind: "serie",
    title: "Kodnamn Björk",
    genre: "Thriller",
    year: 2025,
    description:
      "En pensionerad budbärare kallas tillbaka när gamla gömmor i skogen börjar tömmas. Varje avsnitt är ett nytt uppdrag med samma kodnamn.",
    ...art("kodnamn-bjork"),
    seasons: seriesSeasons(
      "kodnamn-bjork",
      ["Första trädet", "Fel stig", "Vintergömma", "Sista budet"],
      [
        "Ett kuvert utan adress lämnas i en fågelholk.",
        "Kartan stämmer, men stigen har flyttats under natten.",
        "Någon annan har redan varit vid gömman.",
        "Budet måste lämnas innan gryningen, utan att synas.",
      ],
    ),
  },
  {
    id: "kafe-kosmos",
    slug: "kafe-kosmos",
    kind: "serie",
    title: "Kafé Kosmos",
    genre: "Science fiction",
    year: 2026,
    description:
      "Kaféet ligger mellan två busshållplatser och en liten reva i tiden. Stamgästerna beställer samma fika, men kommer från olika år.",
    ...art("kafe-kosmos"),
    seasons: seriesSeasons(
      "kafe-kosmos",
      ["Bord fyra", "Kall mjölk", "Stängt för inventering", "Sista beställningen"],
      [
        "En gäst betalar med mynt som inte präglats än.",
        "Kylen visar väder från en annan vecka.",
        "Personalen hittar ett kvitto från i morgon.",
        "Revan i tiden börjar synas i kaffekopparna.",
      ],
    ),
  },
  {
    id: "hemliga-kartan",
    slug: "hemliga-kartan",
    kind: "serie",
    title: "Hemliga kartan",
    genre: "Äventyr",
    year: 2023,
    description:
      "Syskonen Lo och Sam hittar en karta i farmors atlas. Varje kryss leder till en plats i stan som bara syns om man går dit tillsammans.",
    ...art("hemliga-kartan"),
    seasons: seriesSeasons(
      "hemliga-kartan",
      ["Första krysset", "Bibliotekets källare", "Bron som saknas", "Sista sidan"],
      [
        "Kartan ritas om när de lämnar huset.",
        "Ett lånat lexikon innehåller en ny ledtråd.",
        "Krysset ligger mitt i ån, men bron är borta.",
        "Sista sidan visar tillbaka till farmors kök.",
      ],
    ),
  },
];

export const STREAM_GENRES = Array.from(
  new Set(STREAM_CATALOG.map((item) => item.genre)),
).sort((a, b) => a.localeCompare(b, "sv"));

export function getFeaturedTitle(): StreamTitle {
  return STREAM_CATALOG.find((item) => item.featured) ?? STREAM_CATALOG[0];
}

export function getStreamTitle(slug: string): StreamTitle | undefined {
  return STREAM_CATALOG.find((item) => item.slug === slug);
}

export function getStreamTitleById(id: string): StreamTitle | undefined {
  return STREAM_CATALOG.find((item) => item.id === id);
}

export function listEpisodes(title: StreamTitle): StreamEpisode[] {
  return title.seasons?.flatMap((season) => season.episodes) ?? [];
}

export function getEpisode(
  title: StreamTitle,
  episodeId: string,
): StreamEpisode | undefined {
  return listEpisodes(title).find((episode) => episode.id === episodeId);
}

export function getDefaultEpisode(title: StreamTitle): StreamEpisode | undefined {
  return listEpisodes(title)[0];
}

export function filterCatalog(options: {
  q?: string;
  kind?: StreamKind | "";
  genre?: string;
}): StreamTitle[] {
  const q = options.q?.trim().toLocaleLowerCase("sv") ?? "";
  return STREAM_CATALOG.filter((item) => {
    if (options.kind && item.kind !== options.kind) {
      return false;
    }
    if (options.genre && item.genre !== options.genre) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = `${item.title} ${item.genre} ${item.description}`.toLocaleLowerCase(
      "sv",
    );
    return haystack.includes(q);
  });
}

export function watchHref(title: StreamTitle, episodeId?: string): string {
  if (title.kind === "serie") {
    const episode = episodeId ?? getDefaultEpisode(title)?.id;
    return episode
      ? `/film/titel/${title.slug}/spela/${episode}`
      : `/film/titel/${title.slug}`;
  }
  return `/film/titel/${title.slug}/spela`;
}

export function detailHref(title: StreamTitle): string {
  return `/film/titel/${title.slug}`;
}
