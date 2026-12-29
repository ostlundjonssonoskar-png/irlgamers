import { query } from "@/lib/db";
import type { Film } from "@/lib/films";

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
  "f.id::text, f.title, f.description, f.year, f.genre, f.poster_url, f.backdrop_url, f.is_featured, f.video_url, f.video_url_720, f.video_url_1080, f.video_url_4k";

export async function listFavoriteIds(userId: string): Promise<Set<string>> {
  const result = await query<{ film_id: string }>(
    "SELECT film_id::text FROM favorites WHERE user_id = $1",
    [userId],
  );
  return new Set(result.rows.map((row) => row.film_id));
}

export async function listFavoriteFilms(userId: string): Promise<Film[]> {
  const result = await query<FilmRow>(
    `SELECT ${FILM_COLUMNS}
     FROM favorites fav
     JOIN films f ON f.id = fav.film_id
     WHERE fav.user_id = $1
     ORDER BY fav.created_at DESC`,
    [userId],
  );
  return result.rows.map(mapFilm);
}

export async function toggleFavorite(
  userId: string,
  filmId: string,
): Promise<boolean> {
  const existing = await query(
    "SELECT 1 FROM favorites WHERE user_id = $1 AND film_id = $2",
    [userId, filmId],
  );
  if ((existing.rowCount ?? 0) > 0) {
    await query("DELETE FROM favorites WHERE user_id = $1 AND film_id = $2", [
      userId,
      filmId,
    ]);
    return false;
  }
  await query(
    "INSERT INTO favorites (user_id, film_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [userId, filmId],
  );
  return true;
}

export async function listContinueWatching(userId: string): Promise<Film[]> {
  const result = await query<FilmRow>(
    `SELECT ${FILM_COLUMNS}
     FROM watch_progress wp
     JOIN films f ON f.id = wp.film_id
     WHERE wp.user_id = $1
       AND wp.position_seconds >= 5
       AND (
         wp.duration_seconds IS NULL
         OR wp.position_seconds < wp.duration_seconds * 0.95
       )
     ORDER BY wp.updated_at DESC`,
    [userId],
  );
  return result.rows.map(mapFilm);
}

export async function getWatchProgress(
  userId: string,
  filmId: string,
): Promise<number> {
  const result = await query<{ position_seconds: number }>(
    "SELECT position_seconds FROM watch_progress WHERE user_id = $1 AND film_id = $2",
    [userId, filmId],
  );
  return result.rows[0]?.position_seconds ?? 0;
}

export async function saveWatchProgress(input: {
  userId: string;
  filmId: string;
  positionSeconds: number;
  durationSeconds: number | null;
}): Promise<void> {
  await query(
    `INSERT INTO watch_progress (user_id, film_id, position_seconds, duration_seconds, updated_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (user_id, film_id) DO UPDATE SET
       position_seconds = EXCLUDED.position_seconds,
       duration_seconds = COALESCE(EXCLUDED.duration_seconds, watch_progress.duration_seconds),
       updated_at = now()`,
    [
      input.userId,
      input.filmId,
      input.positionSeconds,
      input.durationSeconds,
    ],
  );
}
