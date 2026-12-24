import { supabase } from "./supabase";

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

// Scope "local" ends only this device's session. If the server can't be
// reached the session is kept, and the error is thrown for the caller to show.
export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
}

// Calls back with the current session (or null) once it is known, then on every
// auth event, token refresh and tab focus included. Don't await supabase calls
// in the callback: it runs inside the auth lock and could deadlock.
// Returns an unsubscribe function.
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
