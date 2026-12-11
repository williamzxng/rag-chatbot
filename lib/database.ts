import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

// Next.js routes and development reloads can share the same pool in one Node process.
const server = globalThis as typeof globalThis & { ragDatabase?: ReturnType<typeof postgres> };
export const documentIdPattern = /^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i;

export function getDatabase() {
  const url = process.env.SUPABASE_DATABASE_URL;
  if (!url) throw new Error("SUPABASE_DATABASE_URL is missing.");
  server.ragDatabase ??= postgres(url, {
    ssl: { ca: readFileSync(join(process.cwd(), "lib", "supabase-ca.crt"), "utf8"), rejectUnauthorized: true },
    prepare: false, // Supabase transaction pooler
    fetch_types: false, // The app reads built-in types and sends pgvector values as text.
    max: 2,
    connect_timeout: 10,
  });
  return server.ragDatabase;
}
