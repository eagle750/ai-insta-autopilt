import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);
let dbDisabled = false;

function markDbDisabled(err: unknown): void {
  if (dbDisabled) return;
  dbDisabled = true;
  // eslint-disable-next-line no-console
  console.warn("[topic-history] DB unavailable; continuing without history.", {
    message: String((err as Error)?.message ?? err),
  });
}

export async function initTopicHistory(): Promise<void> {
  if (dbDisabled) return;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS instagram_posts (
        id SERIAL PRIMARY KEY,
        topic TEXT NOT NULL,
        category TEXT,
        instagram_id TEXT,
        posted_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
  } catch (err) {
    markDbDisabled(err);
  }
}

export async function getRecentTopics(limit = 30): Promise<string[]> {
  if (dbDisabled) return [];
  try {
    const rows = await sql`
      SELECT topic FROM instagram_posts
      ORDER BY posted_at DESC
      LIMIT ${limit}
    `;
    return rows.map((r: Record<string, unknown>) => String(r.topic ?? ""));
  } catch (err) {
    markDbDisabled(err);
    return [];
  }
}

export async function savePostedTopic(
  topic: string,
  category: string,
  instagramId: string
): Promise<void> {
  if (dbDisabled) return;
  try {
    await sql`
      INSERT INTO instagram_posts (topic, category, instagram_id)
      VALUES (${topic}, ${category}, ${instagramId})
    `;
  } catch (err) {
    markDbDisabled(err);
  }
}

