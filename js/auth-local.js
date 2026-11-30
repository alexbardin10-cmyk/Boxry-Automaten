// Zugang:
//  - Gäste: alle, die den Link öffnen. Kein Konto, kein Login.
//  - Admin: ein einziges Team-Konto (info@boxry.de). Nur damit kann man
//    Standorte anlegen, bearbeiten, löschen und Fotos hochladen.
//
// Hinweis: Das Passwort liegt hier nur als SHA-256-Prüfsumme, nicht im Klartext.
// Echten Schutz gibt es erst mit einer Datenbank mit serverseitiger Prüfung
// (z. B. Supabase Auth + Row-Level-Security). Bis dahin speichert der Admin
// ohnehin nur in seinem eigenen Browser.

const ADMIN_EMAIL = "info@boxry.de";
const ADMIN_PASSWORD_SHA256 = "4c52b8a588e5c8618d43f932eef3a1f7a71ed3e42a1150be7537ab3b1b4f3a94";

const SESSION_KEY = "boxry.admin.v2";
const listeners = new Set();
let current = null;

try {
  const raw = localStorage.getItem(SESSION_KEY);
  if (raw) current = JSON.parse(raw);
} catch (e) {}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function setCurrent(u) {
  current = u;
  try {
    if (u) localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
  listeners.forEach((fn) => fn(current));
}

export const authLocal = {
  user() { return current; },
  isAdmin() { return current?.role === "admin"; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  async signIn(email, password) {
    const ok = String(email).trim().toLowerCase() === ADMIN_EMAIL && (await sha256(password)) === ADMIN_PASSWORD_SHA256;
    if (!ok) throw new Error("wrong");
    setCurrent({ id: "admin", email: ADMIN_EMAIL, name: "Boxry Team", role: "admin", superAdmin: true });
    return current;
  },

  async signOut() { setCurrent(null); },

  // Kundenkonten gibt es nur mit Datenbank (Supabase)
  supportsAccounts: false,
  takePendingEvent() { return null; },
  canManage() { return current?.role === "admin"; },
  async signUp() { throw new Error("unsupported"); },
  async resetPassword() { throw new Error("unsupported"); },
  async updatePassword() { throw new Error("unsupported"); },
  async updateName() {},
};
