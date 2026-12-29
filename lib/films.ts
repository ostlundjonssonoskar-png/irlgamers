import { query } from "@/lib/db";

export type Film = {
  id: string;
  title: string;
  description: string;
  year: number;
  genre: string;
  posterUrl: string;
  videoUrl: string;
};

export type FilmInput = {
  title: string;
  description: string;
  year: number;
  genre: string;
  posterUrl: string;
  videoUrl: string;
};

type FilmRow = {
  id: string;
  title: string;
  description: string;
  year: number;
  genre: string;
  poster_url: string;
  video_url: string;
};

function mapFilm(row: FilmRow): Film {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    year: row.year,
    genre: row.genre,
    posterUrl: row.poster_url,
    videoUrl: row.video_url,
  };
}

const FILM_COLUMNS =
  "id::text, title, description, year, genre, poster_url, video_url";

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

export async function createFilm(input: FilmInput): Promise<Film> {
  const result = await query<FilmRow>(
    `INSERT INTO films (title, description, year, genre, poster_url, video_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${FILM_COLUMNS}`,
    [
      input.title,
      input.description,
      input.year,
      input.genre,
      input.posterUrl,
      input.videoUrl,
    ],
  );
  return mapFilm(result.rows[0]);
}

export async function updateFilm(id: string, input: FilmInput): Promise<Film | null> {
  const result = await query<FilmRow>(
    `UPDATE films
     SET title = $2,
         description = $3,
         year = $4,
         genre = $5,
         poster_url = $6,
         video_url = $7,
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
      input.videoUrl,
    ],
  );
  return result.rows[0] ? mapFilm(result.rows[0]) : null;
}

export async function deleteFilm(id: string): Promise<boolean> {
  const result = await query("DELETE FROM films WHERE id = $1", [id]);
  return (result.rowCount ?? 0) > 0;
}
