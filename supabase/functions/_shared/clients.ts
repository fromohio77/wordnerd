import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, "content-type": "application/json" } });
}

/** Admin client (service role) for catalog writes and RPCs that clients can't call. */
export function admin(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

/** Resolve the signed-in user from the request's JWT. Returns null if missing or invalid. */
export async function currentUser(req: Request): Promise<{ id: string } | null> {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await admin().auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id };
}

// Built-in embedding model of the Supabase Edge Runtime (384 dims). The Python pipeline uses
// Supabase/gte-small through sentence-transformers with the same mean pooling + normalization.
// deno-lint-ignore no-explicit-any
const session = new (globalThis as any).Supabase.ai.Session("gte-small");

export async function embed(text: string): Promise<number[]> {
  const out = await session.run(text, { mean_pool: true, normalize: true });
  return Array.from(out as number[]);
}

/** The text that gets embedded for an expression. Same format as pipeline/embed.py. */
export function embeddingText(phrase: string, definitionEn?: string | null): string {
  return definitionEn ? `${phrase}: ${definitionEn}` : phrase;
}
