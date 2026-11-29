// Datenschicht.
// Demo-Modus: speichert im Browser (localStorage).
// Später: gleiche Funktionen gegen Supabase (Tabellen machines, ratings,
// photos) austauschen. Die Oberfläche ruft nur diese Funktionen auf.

import { SEED_MACHINES } from "./seed.js";

const KEY = "boxry.map.v1";
const MAX_PHOTOS = 5;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* privates Fenster o. ä. */ }
  return { machines: structuredClone(SEED_MACHINES), ratings: {}, users: [] };
}

let db = load();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
    return true;
  } catch (e) {
    console.warn("Speichern fehlgeschlagen", e);
    return false;
  }
}

export const MAX_PHOTOS_PER_MACHINE = MAX_PHOTOS;

export const store = {
  async listMachines() {
    return db.machines.map((m) => ({ ...m }));
  },

  async getMachine(id) {
    const m = db.machines.find((x) => x.id === id);
    return m ? { ...m } : null;
  },

  // Nur Admins (wird zusätzlich serverseitig per Row-Level-Security geprüft,
  // sobald Supabase angebunden ist).
  async saveMachine(user, machine) {
    if (!user || user.role !== "admin") throw new Error("Nur Admins können Automaten anlegen oder ändern.");
    const m = { ...machine, photos: (machine.photos || []).slice(0, MAX_PHOTOS) };
    if (!m.id) {
      m.id = slug(m.name) + "-" + Math.random().toString(36).slice(2, 6);
      m.createdAt = new Date().toISOString();
      db.machines.push(m);
    } else {
      const i = db.machines.findIndex((x) => x.id === m.id);
      if (i >= 0) db.machines[i] = m; else db.machines.push(m);
    }
    if (!persist()) throw new Error("Speicher voll. Bitte weniger oder kleinere Fotos verwenden.");
    return { ...m };
  },

  async deleteMachine(user, id) {
    if (!user || user.role !== "admin") throw new Error("Nur Admins können Automaten löschen.");
    db.machines = db.machines.filter((m) => m.id !== id);
    for (const k of Object.keys(db.ratings)) if (k.startsWith(id + "|")) delete db.ratings[k];
    persist();
  },

  // Eine Bewertung pro Nutzer und Automat. Erneutes Bewerten überschreibt.
  async setRating(user, machineId, stars) {
    if (!user) throw new Error("Bitte melde dich an, um zu bewerten.");
    const s = Math.max(1, Math.min(5, Math.round(stars)));
    db.ratings[machineId + "|" + user.id] = { stars: s, at: new Date().toISOString() };
    persist();
    return this.ratingSummary(machineId, user);
  },

  async removeRating(user, machineId) {
    if (!user) return;
    delete db.ratings[machineId + "|" + user.id];
    persist();
  },

  ratingSummary(machineId, user) {
    let sum = 0, count = 0, mine = 0;
    for (const [k, v] of Object.entries(db.ratings)) {
      const [mid, uid] = k.split("|");
      if (mid !== machineId) continue;
      sum += v.stars; count++;
      if (user && uid === user.id) mine = v.stars;
    }
    return { avg: count ? sum / count : 0, count, mine };
  },

  // Registrierte Demo-Konten (nur Demo-Modus)
  users() { return db.users; },
  addUser(u) { db.users.push(u); persist(); },

  resetDemo() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    db = load();
  },
};

function slug(s) {
  return (s || "automat").toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "automat";
}
