import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const passwordProblem = (v: string) => (v.length < 8 ? "Use at least 8 characters." : null);

/** Returns true when the browser was redirected to Google; otherwise the session is ready. */
export async function googleSignIn() {
  const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
  if (r.error) throw r.error;
  if (r.redirected) return true;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Google did not finish signing you in. Please try again.");
  return false;
}
