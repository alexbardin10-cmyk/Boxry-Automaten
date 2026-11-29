// Anmeldung und Rollen.
// Rollen: "admin" (Gründer-Team: darf Automaten anlegen, ändern, Fotos
// hochladen) und "user" (darf ansehen und bewerten).
// Demo-Modus: Konten liegen im Browser. Später: Supabase Auth, die Rolle
// steht dann in der Tabelle profiles und wird per Row-Level-Security
// erzwungen, damit niemand die Rolle im Browser fälschen kann.

import { DEMO_USERS } from "./seed.js";
import { store } from "./store.js";

const SESSION_KEY = "boxry.session.v1";
const listeners = new Set();
let current = null;

try {
  const raw = localStorage.getItem(SESSION_KEY);
  if (raw) current = JSON.parse(raw);
} catch (e) {}

function allUsers() { return [...DEMO_USERS, ...store.users()]; }

function publicUser(u) { return u ? { id: u.id, email: u.email, name: u.name, role: u.role } : null; }

function setCurrent(u) {
  current = publicUser(u);
  try {
    if (current) localStorage.setItem(SESSION_KEY, JSON.stringify(current));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
  listeners.forEach((fn) => fn(current));
}

export const auth = {
  user() { return current; },
  isAdmin() { return current?.role === "admin"; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  async signIn(email, password) {
    const u = allUsers().find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!u || u.password !== password) throw new Error("E-Mail oder Passwort stimmt nicht.");
    setCurrent(u);
    return current;
  },

  // Neue Konten sind immer normale Nutzer. Admin-Rechte vergibt nur das Team.
  async signUp(name, email, password) {
    email = String(email).trim();
    if (!name.trim()) throw new Error("Bitte gib deinen Namen ein.");
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Bitte gib eine gültige E-Mail-Adresse ein.");
    if (password.length < 6) throw new Error("Das Passwort braucht mindestens 6 Zeichen.");
    if (allUsers().some((x) => x.email.toLowerCase() === email.toLowerCase()))
      throw new Error("Für diese E-Mail gibt es schon ein Konto. Melde dich an.");
    const u = { id: "u-" + Math.random().toString(36).slice(2, 10), email, password, name: name.trim(), role: "user" };
    store.addUser(u);
    setCurrent(u);
    return current;
  },

  async signOut() { setCurrent(null); },
};
