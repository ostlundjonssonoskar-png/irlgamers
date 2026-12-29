import { query } from "@/lib/db";

export type Film = {
  id: string;
  title: string;
  description: string;
  year: number;
  genre: string;
  posterUrl: string;
  backdropUrl: string | null;
  isFeatured: boolean;
  videoUrl: string;
  videoUrl720: string | null;
  videoUrl1080: string | null;
  videoUrl4k: string | null;
};

export type FilmInput = {
  title: string;
  description: string;
  year: number;
  genre: string;
  posterUrl: string;
  backdropUrl: string | null;
  isFeatured: boolean;
  videoUrl: string;
  videoUrl720: string | null;
  videoUrl1080: string | null;
  videoUrl4k: string | null;
};

type FilmRow = {
  id: string;
  title: string;
  description: string;
  year: number;
  genre: string;
  poster_url: string;
  backdrop_url: string | null;
  is_featured: boolean;
  video_url: string;
  video_url_720: string | null;
  video_url_1080: string | null;
  video_url_4k: string | null;
};

function mapFilm(row: FilmRow): Film {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    year: row.year,
    genre: row.genre,
    posterUrl: row.poster_url,
    backdropUrl: row.backdrop_url,
    isFeatured: row.is_featured,
    videoUrl: row.video_url,
    videoUrl720: row.video_url_720,
    videoUrl1080: row.video_url_1080,
    videoUrl4k: row.video_url_4k,
  };
}

const FILM_COLUMNS =
  "id::text, title, description, year, genre, poster_url, backdrop_url, is_featured, video_url, video_url_720, video_url_1080, video_url_4k";

export async function listFilms(filters: {
  q?: string;
  genre?: string;
}): Promise<Film[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.q) {
    params.push(`%${filters.q}%`);
    clauses.push(
      `(title ILIKE $${params.length} OR description ILIKE $${params.length})`,
    );
  }

  if (filters.genre) {
    params.push(filters.genre);
    clauses.push(`genre = $${params.length}`);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const result = await query<FilmRow>(
    `SELECT ${FILM_COLUMNS} FROM films ${where} ORDER BY created_at DESC`,
    params,
  );
  return result.rows.map(mapFilm);
}

export async function listGenres(): Promise<string[]> {
  const result = await query<{ genre: string }>(
    "SELECT DISTINCT genre FROM films ORDER BY genre ASC",
  );
  return result.rows.map((row) => row.genre);
}

export async function getFilm(id: string): Promise<Film | null> {
  if (!/^\d+$/.test(id)) {
    return null;
  }
  const result = await query<FilmRow>(
    `SELECT ${FILM_COLUMNS} FROM films WHERE id = $1`,
    [id],
  );
  return result.rows[0] ? mapFilm(result.rows[0]) : null;
}

export async function getFeaturedFilm(): Promise<Film | null> {
  const featured = await query<FilmRow>(
    `SELECT ${FILM_COLUMNS} FROM films WHERE is_featured = TRUE ORDER BY updated_at DESC LIMIT 1`,
  );
  if (featured.rows[0]) {
    return mapFilm(featured.rows[0]);
  }
  const newest = await query<FilmRow>(
    `SELECT ${FILM_COLUMNS} FROM films ORDER BY created_at DESC LIMIT 1`,
  );
  return newest.rows[0] ? mapFilm(newest.rows[0]) : null;
}

async function clearOtherFeatured(exceptId?: string): Promise<void> {
  if (exceptId) {
    await query("UPDATE films SET is_featured = FALSE WHERE id <> $1", [exceptId]);
    return;
  }
  await query("UPDATE films SET is_featured = FALSE");
}

export async function createFilm(input: FilmInput): Promise<Film> {
  if (input.isFeatured) {
    await clearOtherFeatured();
  }
  const result = await query<FilmRow>(
    `INSERT INTO films (
       title, description, year, genre, poster_url, backdrop_url, is_featured, video_url,
       video_url_720, video_url_1080, video_url_4k
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING ${FILM_COLUMNS}`,
    [
      input.title,
      input.description,
      input.year,
      input.genre,
      input.posterUrl,
      input.backdropUrl,
      input.isFeatured,
      input.videoUrl,
      input.videoUrl720,
      input.videoUrl1080,
      input.videoUrl4k,
    ],
  );
  return mapFilm(result.rows[0]);
}

export async function updateFilm(id: string, input: FilmInput): Promise<Film | null> {
  if (input.isFeatured) {
    await clearOtherFeatured(id);
  }
  const result = await query<FilmRow>(
    `UPDATE films
     SET title = $2,
         description = $3,
         year = $4,
         genre = $5,
         poster_url = $6,
         backdrop_url = $7,
         is_featured = $8,
         video_url = $9,
         video_url_720 = $10,
         video_url_1080 = $11,
         video_url_4k = $12,
         updated_at = now()
     WHERE id = $1
     RETURNING ${FILM_COLUMNS}`,
    [
      id,
      input.title,
      input.description,
      input.year,
      input.genre,
      input.posterUrl,
      input.backdropUrl,
      input.isFeatured,
      input.videoUrl,
      input.videoUrl720,
      input.videoUrl1080,
      input.videoUrl4k,
    ],
  );
  return result.rows[0] ? mapFilm(result.rows[0]) : null;
}

export async function deleteFilm(id: string): Promise<boolean> {
  const result = await query("DELETE FROM films WHERE id = $1", [id]);
  return (result.rowCount ?? 0) > 0;
}
