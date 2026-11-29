// Admin-Login über Supabase Auth. Das Passwort wird nur auf dem Server geprüft.
// Admin ist, wessen E-Mail in der Tabelle "admins" steht (info@boxry.de).
import { supa } from "./supa.js";

const listeners = new Set();
let current = null;

async function resolveUser(session) {
  if (!session) return null;
  const c = await supa();
  const { data } = await c.rpc("is_admin");
  return data ? { id: session.user.id, email: session.user.email, name: "Boxry Team", role: "admin" } : null;
}

function set(u) { current = u; listeners.forEach((fn) => fn(current)); }

export const authSupabase = {
  async init() {
    const c = await supa();
    const { data } = await c.auth.getSession();
    current = await resolveUser(data.session);
    c.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT") set(null);
      else if (event === "TOKEN_REFRESHED" && !current) set(await resolveUser(session));
    });
  },
  user() { return current; },
  isAdmin() { return current?.role === "admin"; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  async signIn(email, password) {
    const c = await supa();
    const { data, error } = await c.auth.signInWithPassword({ email: String(email).trim(), password });
    if (error) throw new Error("wrong");
    const u = await resolveUser(data.session);
    if (!u) { await c.auth.signOut(); throw new Error("wrong"); }
    set(u);
    return u;
  },

  async signOut() {
    const c = await supa();
    await c.auth.signOut();
    set(null);
  },
};
