// Read public project settings to verify the URL and key without touching any tables.
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in .env.local.");
  process.exit(1);
}

try {
  const response = await fetch(new URL("/auth/v1/settings", url), {
    headers: { apikey: key },
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Supabase returned HTTP ${response.status}.`);
  const settings = await response.json();
  if (!settings.external) throw new Error("Unexpected project settings response.");
  console.log(`Connected to Supabase at ${new URL(url).hostname}.`);
} catch (error) {
  console.error("Supabase connection check failed.", error.message);
  process.exitCode = 1;
}
