import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function isLocalDatabase(url: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(url);
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL saknas");
  }

  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      ssl: isLocalDatabase(connectionString)
        ? undefined
        : { rejectUnauthorized: false },
    });
    attachDatabasePool(pool);
  }

  return pool;
}

async function createSchema(): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(87236401)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        is_admin BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS films (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        year INTEGER NOT NULL,
        genre TEXT NOT NULL,
        poster_url TEXT NOT NULL,
        video_url TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "ALTER TABLE films ADD COLUMN IF NOT EXISTS video_url_720 TEXT",
    );
    await client.query(
      "ALTER TABLE films ADD COLUMN IF NOT EXISTS video_url_1080 TEXT",
    );
    await client.query(
      "ALTER TABLE films ADD COLUMN IF NOT EXISTS video_url_4k TEXT",
    );
    await client.query(
      "ALTER TABLE films ADD COLUMN IF NOT EXISTS backdrop_url TEXT",
    );
    await client.query(
      "ALTER TABLE films ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS favorites (
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        film_id BIGINT NOT NULL REFERENCES films(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, film_id)
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS watch_progress (
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        film_id BIGINT NOT NULL REFERENCES films(id) ON DELETE CASCADE,
        position_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
        duration_seconds DOUBLE PRECISION,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, film_id)
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        plan TEXT NOT NULL,
        billing_interval TEXT NOT NULL,
        status TEXT NOT NULL,
        current_period_end TIMESTAMPTZ,
        cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
        stripe_customer_id TEXT,
        stripe_subscription_id TEXT UNIQUE,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TIMESTAMPTZ NOT NULL,
        used_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS password_reset_requests (
        email TEXT PRIMARY KEY,
        window_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        request_count INTEGER NOT NULL DEFAULT 0,
        last_requested_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS films_genre_idx ON films (genre)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS films_created_at_idx ON films (created_at DESC)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS subscriptions_customer_idx ON subscriptions (stripe_customer_id)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS subscriptions_stripe_sub_idx ON subscriptions (stripe_subscription_id)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS favorites_user_idx ON favorites (user_id, created_at DESC)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS watch_progress_user_idx ON watch_progress (user_id, updated_at DESC)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS films_featured_idx ON films (is_featured) WHERE is_featured = TRUE",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS password_reset_tokens_user_id_idx ON password_reset_tokens (user_id)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS password_reset_tokens_expires_at_idx ON password_reset_tokens (expires_at)",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS live_categories (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS live_channels (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        slug TEXT NOT NULL UNIQUE,
        display_name TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        category_id BIGINT REFERENCES live_categories(id) ON DELETE SET NULL,
        stream_key TEXT NOT NULL UNIQUE,
        ingest_id TEXT UNIQUE,
        key_version INTEGER NOT NULL DEFAULT 0,
        banned BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS live_follows (
        follower_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        channel_id BIGINT NOT NULL REFERENCES live_channels(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (follower_id, channel_id)
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS live_chat_messages (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        channel_id BIGINT NOT NULL REFERENCES live_channels(id) ON DELETE CASCADE,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        body TEXT NOT NULL,
        deleted BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS live_chat_channel_idx ON live_chat_messages (channel_id, id)",
    );
    await client.query(
      "ALTER TABLE live_chat_messages ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'chat'",
    );
    await client.query(
      "ALTER TABLE live_chat_messages ADD COLUMN IF NOT EXISTS buyers_amount INTEGER",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS buyers_wallets (
        user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
        received INTEGER NOT NULL DEFAULT 0 CHECK (received >= 0),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS buyers_purchases (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        package_id TEXT NOT NULL,
        buyers_amount INTEGER NOT NULL CHECK (buyers_amount > 0),
        amount_ore INTEGER NOT NULL CHECK (amount_ore > 0),
        stripe_session_id TEXT UNIQUE,
        stripe_payment_intent_id TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        credited_amount INTEGER NOT NULL DEFAULT 0,
        clawed_back INTEGER NOT NULL DEFAULT 0,
        held_amount INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS buyers_purchases_payment_intent_idx ON buyers_purchases (stripe_payment_intent_id)",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS buyers_ledger (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        delta INTEGER NOT NULL,
        balance_after INTEGER NOT NULL,
        received_after INTEGER NOT NULL,
        kind TEXT NOT NULL,
        counterpart_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
        channel_id BIGINT REFERENCES live_channels(id) ON DELETE SET NULL,
        purchase_id BIGINT REFERENCES buyers_purchases(id) ON DELETE SET NULL,
        chat_message_id BIGINT REFERENCES live_chat_messages(id) ON DELETE SET NULL,
        stripe_event_id TEXT,
        note TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS buyers_ledger_user_idx ON buyers_ledger (user_id, id)",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS buyers_stripe_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS live_channels_category_idx ON live_channels (category_id)",
    );
    await client.query("ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS ingest_id TEXT");
    await client.query(
      "ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS key_version INTEGER NOT NULL DEFAULT 0",
    );
    await client.query(
      "ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS is_live BOOLEAN NOT NULL DEFAULT FALSE",
    );
    await client.query(
      "ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS viewer_count INTEGER NOT NULL DEFAULT 0",
    );
    await client.query(
      "ALTER TABLE live_categories ADD COLUMN IF NOT EXISTS cover_url TEXT",
    );
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT");
    await client.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS users_username_idx ON users (username) WHERE username IS NOT NULL",
    );
    await client.query("ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS avatar_url TEXT");
    await client.query("ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS banner_url TEXT");
    await client.query(
      "ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS about TEXT NOT NULL DEFAULT ''",
    );
    await client.query("ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS mux_live_stream_id TEXT");
    await client.query("ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS mux_playback_id TEXT");
    await client.query("ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS mux_stream_key TEXT");
    await client.query("ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS mux_srt_passphrase TEXT");
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS live_channels_mux_live_stream_id_idx
      ON live_channels (mux_live_stream_id)
      WHERE mux_live_stream_id IS NOT NULL
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS live_channels_mux_playback_id_idx
      ON live_channels (mux_playback_id)
      WHERE mux_playback_id IS NOT NULL
    `);
    await client.query(`
      UPDATE users u
      SET username = c.slug
      FROM live_channels c
      WHERE c.user_id = u.id AND u.username IS NULL
    `);
    await client.query(`
      UPDATE users
      SET username = 'user' || id::text
      WHERE username IS NULL
    `);
    await client.query(`
      INSERT INTO live_channels (user_id, slug, display_name, stream_key)
      SELECT u.id, u.username, u.username, md5(random()::text || clock_timestamp()::text || u.id::text)
      FROM users u
      LEFT JOIN live_channels c ON c.user_id = u.id
      WHERE c.id IS NULL AND u.username IS NOT NULL
      ON CONFLICT DO NOTHING
    `);
    await client.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS live_channels_ingest_id_idx ON live_channels (ingest_id) WHERE ingest_id IS NOT NULL",
    );
    await client.query(
      "ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS monetization_status TEXT NOT NULL DEFAULT 'none'",
    );
    await client.query(
      "ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS monetization_applied_at TIMESTAMPTZ",
    );
    await client.query(
      "ALTER TABLE live_channels ADD COLUMN IF NOT EXISTS monetization_approved_at TIMESTAMPTZ",
    );
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'live_channels_monetization_status_check'
        ) THEN
          ALTER TABLE live_channels
            ADD CONSTRAINT live_channels_monetization_status_check
            CHECK (monetization_status IN ('none', 'applied', 'approved', 'rejected'));
        END IF;
      END $$;
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS stream_sessions (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        channel_id BIGINT NOT NULL REFERENCES live_channels(id) ON DELETE CASCADE,
        started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        ended_at TIMESTAMPTZ,
        peak_viewers INTEGER NOT NULL DEFAULT 0,
        avg_viewers DOUBLE PRECISION NOT NULL DEFAULT 0,
        sample_count INTEGER NOT NULL DEFAULT 0,
        viewer_sum INTEGER NOT NULL DEFAULT 0,
        last_sampled_at TIMESTAMPTZ
      )
    `);
    await client.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS stream_sessions_open_channel_idx ON stream_sessions (channel_id) WHERE ended_at IS NULL",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS stream_sessions_channel_started_idx ON stream_sessions (channel_id, started_at DESC)",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS stream_viewer_presence (
        session_id BIGINT NOT NULL REFERENCES stream_sessions(id) ON DELETE CASCADE,
        identity TEXT NOT NULL,
        first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (session_id, identity)
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS stream_viewer_samples (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        session_id BIGINT NOT NULL REFERENCES stream_sessions(id) ON DELETE CASCADE,
        sampled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        viewers INTEGER NOT NULL CHECK (viewers >= 0)
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS stream_viewer_samples_session_idx ON stream_viewer_samples (session_id, sampled_at)",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS creator_applications (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        channel_id BIGINT NOT NULL REFERENCES live_channels(id) ON DELETE CASCADE,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'pending',
        followers INTEGER NOT NULL,
        stream_days INTEGER NOT NULL,
        avg_viewers DOUBLE PRECISION NOT NULL,
        reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
        reviewed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS creator_applications_pending_channel_idx ON creator_applications (channel_id) WHERE status = 'pending'",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS creator_applications_status_idx ON creator_applications (status, created_at)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS creator_applications_user_idx ON creator_applications (user_id)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS creator_applications_reviewed_by_idx ON creator_applications (reviewed_by)",
    );
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'creator_applications_status_check'
        ) THEN
          ALTER TABLE creator_applications
            ADD CONSTRAINT creator_applications_status_check
            CHECK (status IN ('pending', 'approved', 'rejected'));
        END IF;
      END $$;
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS channel_subscriptions (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        channel_id BIGINT NOT NULL REFERENCES live_channels(id) ON DELETE CASCADE,
        creator_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        stripe_subscription_id TEXT UNIQUE,
        stripe_customer_id TEXT,
        status TEXT NOT NULL,
        current_period_end TIMESTAMPTZ,
        cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (user_id, channel_id)
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS channel_subscriptions_channel_idx ON channel_subscriptions (channel_id, status)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS channel_subscriptions_creator_idx ON channel_subscriptions (creator_user_id)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS channel_subscriptions_customer_idx ON channel_subscriptions (stripe_customer_id)",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS creator_earnings_ledger (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        creator_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        channel_id BIGINT NOT NULL REFERENCES live_channels(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        amount_ore INTEGER NOT NULL CHECK (amount_ore >= 0),
        stripe_invoice_id TEXT UNIQUE,
        stripe_event_id TEXT,
        note TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "CREATE INDEX IF NOT EXISTS creator_earnings_ledger_creator_idx ON creator_earnings_ledger (creator_user_id, created_at DESC)",
    );
    await client.query(
      "CREATE INDEX IF NOT EXISTS creator_earnings_ledger_channel_idx ON creator_earnings_ledger (channel_id)",
    );
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'creator_earnings_ledger_kind_check'
        ) THEN
          ALTER TABLE creator_earnings_ledger
            ADD CONSTRAINT creator_earnings_ledger_kind_check
            CHECK (kind IN ('subscription', 'ad'));
        END IF;
      END $$;
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS channel_stripe_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      INSERT INTO live_categories (slug, name, sort_order)
      VALUES
        ('fortnite', 'Fortnite', 10),
        ('just-chatting', 'Just Chatting', 20),
        ('irl', 'IRL', 30),
        ('gta-v', 'GTA V', 40),
        ('minecraft', 'Minecraft', 50),
        ('counter-strike-2', 'Counter-Strike 2', 60),
        ('valorant', 'Valorant', 70),
        ('league-of-legends', 'League of Legends', 80),
        ('ea-fc', 'EA FC', 90),
        ('rust', 'Rust', 100),
        ('fivem', 'FiveM', 110)
      ON CONFLICT (slug) DO NOTHING
    `);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function isDeadlock(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "40P01",
  );
}

async function backfillUserChannels(): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(87236401)");
    await client.query(`
      UPDATE users u
      SET username = c.slug
      FROM live_channels c
      WHERE c.user_id = u.id AND (u.username IS NULL OR u.username = '')
    `);
    await client.query(`
      UPDATE users
      SET username = 'user' || id::text
      WHERE username IS NULL OR username = ''
    `);
    await client.query(`
      INSERT INTO live_channels (user_id, slug, display_name, stream_key)
      SELECT u.id, u.username, COALESCE(u.username, 'user' || u.id::text),
             md5(random()::text || clock_timestamp()::text || u.id::text)
      FROM users u
      LEFT JOIN live_channels c ON c.user_id = u.id
      WHERE c.id IS NULL AND u.username IS NOT NULL
      ON CONFLICT DO NOTHING
    `);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function withDeadlockRetry(fn: () => Promise<void>): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      await fn();
      return;
    } catch (error) {
      lastError = error;
      if (!isDeadlock(error) || attempt === 3) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
    }
  }
  throw lastError;
}

export async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = withDeadlockRetry(async () => {
      await createSchema();
      await backfillUserChannels();
    }).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

export async function query<T extends QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  await ensureSchema();
  return getPool().query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
