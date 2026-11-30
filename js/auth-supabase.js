// Konten über Supabase Auth. Passwörter werden nur auf dem Server geprüft.
//  - Kunde: jedes Konto mit bestätigter E-Mail
//  - Betreiber-Admin: Mitglied (owner/admin) eines Betreibers (public.tenant_members)
//  - Super-Admin: E-Mail in public.admins (info@boxry.de)
import { supa } from "./supa.js";

export const BOXRY_TENANT = "00000000-0000-0000-0000-00000000b0c5";

const listeners = new Set();
let current = null;
let pendingEvent = null; // "recovery" | "confirmed" | "linkError"
// Den Link-Hash sofort merken: supabase-js leert ihn beim Start
const START_HASH = location.hash;

function redirectUrl() { return location.origin + location.pathname; }

async function resolveUser(session) {
  if (!session) return null;
  const c = await supa();
  const u = session.user;
  let superAdmin = false, tenants = [], name = u.user_metadata?.display_name || "";
  const r = await c.rpc("my_role");
  if (!r.error && r.data) {
    superAdmin = !!r.data.super_admin;
    tenants = r.data.tenants || [];
    name = r.data.display_name || name;
  } else {
    // Update 2 noch nicht eingespielt: nur Super-Admin-Prüfung
    const a = await c.rpc("is_admin");
    superAdmin = !!a.data;
  }
  const managed = tenants.filter((x) => x.role === "owner" || x.role === "admin");
  const isAdmin = superAdmin || managed.length > 0;
  return {
    id: u.id, email: u.email,
    name: name || (superAdmin ? "Boxry Team" : u.email.split("@")[0]),
    role: isAdmin ? "admin" : "customer",
    superAdmin, tenants,
    tenantId: managed[0]?.id || (superAdmin && !r.error ? BOXRY_TENANT : null),
    tenantName: managed[0]?.name || (superAdmin ? "Boxry" : ""),
  };
}

function set(u) { current = u; listeners.forEach((fn) => fn(current)); }

function errCode(error) {
  const m = (error?.message || "").toLowerCase();
  if (m.includes("not confirmed")) return "unconfirmed";
  if (m.includes("already registered") || m.includes("already been registered")) return "exists";
  if (m.includes("password")) return "weak";
  if (m.includes("rate") || error?.status === 429) return "rate";
  if (m.includes("invalid login")) return "wrong";
  return "wrong";
}

export const authSupabase = {
  supportsAccounts: true,
  async init() {
    const c = await supa();
    const isRecovery = /type=recovery/.test(START_HASH);
    const isSignup = /type=(signup|email|magiclink)/.test(START_HASH);
    const isError = /error_code=|error=/.test(START_HASH);
    const { data } = await c.auth.getSession();
    current = await resolveUser(data.session);
    if (isRecovery) pendingEvent = "recovery";
    else if (isSignup && current) pendingEvent = "confirmed";
    else if (isError) pendingEvent = "linkError";
    if (isRecovery || isSignup || isError) history.replaceState(null, "", location.pathname + location.search);
    c.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT") set(null);
      else if (event === "PASSWORD_RECOVERY") { pendingEvent = "recovery"; set(await resolveUser(session)); }
      else if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") && session && current?.id !== session.user.id) {
        set(await resolveUser(session));
      }
    });
  },
  /** Einmalig abholen: "recovery" (neues Passwort setzen) oder "confirmed" (E-Mail bestätigt) */
  takePendingEvent() { const e = pendingEvent; pendingEvent = null; return e; },
  user() { return current; },
  isAdmin() { return current?.role === "admin"; },
  /** Darf der Nutzer diesen Automaten bearbeiten? */
  canManage(machine) {
    if (!current || current.role !== "admin") return false;
    if (current.superAdmin || !machine) return true;
    return current.tenants.some((x) => x.id === machine.tenantId && (x.role === "owner" || x.role === "admin"));
  },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  async signIn(email, password) {
    const c = await supa();
    const { data, error } = await c.auth.signInWithPassword({ email: String(email).trim(), password });
    if (error) throw new Error(errCode(error));
    const u = await resolveUser(data.session);
    set(u);
    return u;
  },

  /** Registrierung: Supabase schickt eine Bestätigungs-Mail. Erst danach ist man angemeldet. */
  async signUp(name, email, password) {
    const c = await supa();
    const { data, error } = await c.auth.signUp({
      email: String(email).trim(), password,
      options: { data: { display_name: String(name).trim().slice(0, 60) }, emailRedirectTo: redirectUrl() },
    });
    if (error) throw new Error(errCode(error));
    // Bereits registrierte Adresse: Supabase liefert einen Nutzer ohne Identitäten
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error("exists");
    if (data.session) { set(await resolveUser(data.session)); return { confirmed: true }; }
    return { confirmed: false };
  },

  async resetPassword(email) {
    const c = await supa();
    const { error } = await c.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: redirectUrl() });
    if (error) throw new Error(errCode(error));
  },

  async updatePassword(password) {
    const c = await supa();
    const { error } = await c.auth.updateUser({ password });
    if (error) throw new Error(errCode(error));
  },

  async updateName(name) {
    const c = await supa();
    const n = String(name).trim().slice(0, 60);
    await c.auth.updateUser({ data: { display_name: n } });
    await c.from("profiles").update({ display_name: n }).eq("id", current.id);
    set({ ...current, name: n || current.name });
  },

  async signOut() {
    const c = await supa();
    await c.auth.signOut();
    set(null);
  },
};
