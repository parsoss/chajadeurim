import { createRequire } from "node:module";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const config = JSON.parse(process.argv[1]);
const requireBackend = createRequire(join(process.cwd(), "package.json"));
const { Pool } = requireBackend("pg");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  connectionTimeoutMillis: 4_000,
  statement_timeout: 4_000,
  application_name: "chajastatus-readonly",
});
pool.on("error", () => {});

// A closed SSH channel must also stop the remote monitor and its DB connection.
process.stdout.on("error", () => process.exit(0));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.once(signal, () => process.exit(0));
}

async function checkHttp(url, method = "GET") {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      method,
      signal: AbortSignal.timeout(4_000),
    });
    await response.arrayBuffer();
    return { ok: response.ok, status: response.status, ms: Date.now() - started };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

const modelQueries = [
  {
    model: "User", table: "users", count: "users",
    summary: ["id", "email", "nickname", "email_verified", "created_at"],
    query: `SELECT email, nickname, email_verified, created_at, updated_at, id
      FROM users ORDER BY created_at DESC, id DESC LIMIT $1`,
  },
  {
    model: "Session", table: "sessions", count: "sessions",
    summary: ["email", "last_active_at", "expires_at", "valid"],
    query: `SELECT u.email, u.nickname, s.created_at, s.last_active_at, s.expires_at,
      (s.expires_at > now() AND s.last_active_at > now() - interval '3 days') AS valid,
      s.user_id, s.mfa, s.metadata
      FROM sessions s JOIN users u ON u.id = s.user_id
      ORDER BY s.created_at DESC, s.id DESC LIMIT $1`,
  },
  {
    model: "EmailToken", table: "email_tokens", count: "email_tokens",
    summary: ["email", "purpose", "created_at", "expires_at"],
    query: `SELECT email, purpose, created_at, expires_at, user_id
      FROM email_tokens ORDER BY created_at DESC, id DESC LIMIT $1`,
  },
  {
    model: "Category", table: "categories", count: "categories",
    summary: ["id", "name", "sort_order"],
    query: `SELECT id, name, sort_order FROM categories
      ORDER BY sort_order, id LIMIT $1`,
  },
  {
    model: "Post", table: "posts", count: "posts",
    summary: ["id", "title", "author", "kind", "status", "created_at"],
    query: `SELECT p.title, p.description, u.nickname AS author, u.email AS author_email,
      p.kind, p.status, c.name AS category, p.location_name, p.happened_at,
      p.resolved_at, p.created_at, p.updated_at, p.id, p.author_id, p.category_id,
      p.latitude, p.longitude
      FROM posts p JOIN users u ON u.id = p.author_id
      JOIN categories c ON c.id = p.category_id
      ORDER BY p.created_at DESC, p.id DESC LIMIT $1`,
  },
  {
    model: "PostRecommendation", table: "post_recommendations", count: "recommendations",
    summary: ["post_title", "nickname", "email", "created_at"],
    query: `SELECT p.title AS post_title, u.nickname, u.email, r.*
      FROM post_recommendations r JOIN posts p ON p.id = r.post_id
      JOIN users u ON u.id = r.user_id
      ORDER BY r.created_at DESC, r.post_id, r.user_id LIMIT $1`,
  },
  {
    model: "PostImage", table: "post_images", count: "post_images",
    summary: ["id", "post_title", "storage_path", "created_at"],
    query: `SELECT p.title AS post_title, i.* FROM post_images i
      JOIN posts p ON p.id = i.post_id
      ORDER BY i.created_at DESC, i.id DESC LIMIT $1`,
  },
  {
    model: "ChatRoom", table: "chat_rooms", count: "chat_rooms",
    summary: ["id", "post_title", "owner", "requester", "message_count", "created_at"],
    query: `SELECT p.title AS post_title, owner.nickname AS owner,
      requester.nickname AS requester,
      (SELECT count(*)::int FROM messages m WHERE m.room_id = r.id) AS message_count,
      r.*, owner.email AS owner_email, requester.email AS requester_email
      FROM chat_rooms r JOIN posts p ON p.id = r.post_id
      JOIN users owner ON owner.id = r.owner_id
      JOIN users requester ON requester.id = r.requester_id
      ORDER BY r.created_at DESC, r.id DESC LIMIT $1`,
  },
  {
    model: "Message", table: "messages", count: "messages",
    summary: ["id", "post_title", "sender", "body", "created_at"],
    query: `SELECT p.title AS post_title, u.nickname AS sender, m.body, m.created_at,
      m.id, m.room_id, m.sender_id, u.email AS sender_email
      FROM messages m JOIN users u ON u.id = m.sender_id
      JOIN chat_rooms r ON r.id = m.room_id JOIN posts p ON p.id = r.post_id
      ORDER BY m.created_at DESC, m.id DESC LIMIT $1`,
  },
];

async function checkDatabase() {
  const started = Date.now();
  let db;
  try {
    db = await pool.connect();
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const result = await db.query(`
      SELECT
        current_database() AS name,
        pg_size_pretty(pg_database_size(current_database())) AS size,
        (SELECT count(*)::int FROM users) AS users,
        (SELECT count(*)::int FROM sessions) AS sessions,
        (SELECT count(*)::int FROM email_tokens) AS email_tokens,
        (SELECT count(*)::int FROM categories) AS categories,
        (SELECT count(*)::int FROM users WHERE email_verified) AS verified_users,
        (SELECT count(*)::int FROM posts) AS posts,
        (SELECT count(*)::int FROM post_images) AS post_images,
        (SELECT count(*)::int FROM chat_rooms) AS chat_rooms,
        (SELECT count(*)::int FROM messages) AS messages,
        (SELECT count(*)::int FROM post_recommendations) AS recommendations,
        (SELECT count(*)::int FROM sessions
          WHERE expires_at > now()
            AND last_active_at > now() - interval '3 days') AS valid_sessions,
        (SELECT json_build_object('title', title, 'created_at', created_at)
          FROM posts ORDER BY created_at DESC, id DESC LIMIT 1) AS latest_post
    `);
    const models = [];
    for (const definition of modelQueries) {
      const preview = await db.query(definition.query, [config.rows ?? 5]);
      models.push({
        model: definition.model,
        table: definition.table,
        total: result.rows[0][definition.count],
        summary_fields: definition.summary,
        rows: preview.rows,
      });
    }
    await db.query("ROLLBACK");
    return { ok: true, ms: Date.now() - started, ...result.rows[0], models };
  } catch (error) {
    if (db) await db.query("ROLLBACK").catch(() => {});
    return { ok: false, error: error.message };
  } finally {
    db?.release();
  }
}

try {
  do {
    const [site, api, database] = await Promise.all([
      checkHttp(config.siteUrl, "HEAD"),
      checkHttp(config.apiUrl),
      checkDatabase(),
    ]);
    process.stdout.write(
      `${JSON.stringify({ checked_at: new Date().toISOString(), site, api, database })}\n`,
    );
    if (config.once) break;
    await delay(2_000);
  } while (true);
} finally {
  await pool.end();
}
