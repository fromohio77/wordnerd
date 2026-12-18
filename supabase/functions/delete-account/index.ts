// POST /functions/v1/delete-account
// Deletes the signed-in user's account. Every per-user table references auth.users with
// "on delete cascade", so their words, reviews, sentences, settings and logs go with it.
// Shared catalog rows (expressions, examples) are not personal data and stay.
// Required by App Store guideline 5.1.1(v) for apps that let people create an account.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { admin, cors, currentUser, json } from "../_shared/clients.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const user = await currentUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  const { error } = await admin().auth.admin.deleteUser(user.id);
  if (error) return json({ error: error.message }, 500);
  return json({ deleted: true });
});
