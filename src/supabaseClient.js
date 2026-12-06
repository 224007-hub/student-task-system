import { createClient } from "@supabase/supabase-js";

// Values come from .env.local (see .env.example):
//   Supabase Dashboard > Project Settings > API Keys
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const IS_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_KEY);

if (!IS_CONFIGURED) {
  console.error(
    "Supabase is not configured. Copy .env.example to .env.local and fill in " +
      "VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then restart `npm run dev`."
  );
}

// The publishable key is safe in the browser: Row Level Security decides
// what each signed-in user can read, and nobody can write directly.
export const supabase = createClient(
  SUPABASE_URL || "http://localhost:54321",
  SUPABASE_KEY || "missing-key",
  { auth: { persistSession: true, autoRefreshToken: true } }
);
