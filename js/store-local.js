// Datenschicht.
// Im Moment: speichert im Browser (localStorage). Gäste brauchen kein Konto;
// jedes Gerät bekommt eine anonyme ID, damit es pro Automat nur eine
// Bewertung und pro Wunsch nur eine Stimme gibt.
// Später: dieselben Funktionen gegen eine gemeinsame Datenbank (z. B. Supabase)
// austauschen, damit alle dieselben Standorte, Bewertungen und Wünsche sehen.

import { SEED_MACHINES, SEED_OFFER, SEED_LOYALTY } from "./seed.js";

const KEY = "boxry.map.v2";
const DEVICE_KEY = "boxry.device";
const MAX_PHOTOS = 5;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { wishes: [], offer: structuredClone(SEED_OFFER), ...JSON.parse(raw) };
  } catch (e) { /* privates Fenster o. ä. */ }
  return { machines: structuredClone(SEED_MACHINES), ratings: {}, wishes: [], offer: structuredClone(SEED_OFFER) };
}

let db = load();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch (e) { console.warn("Speichern fehlgeschlagen", e); return false; }
}

function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) { id = "d-" + crypto.getRandomValues(new Uint32Array(2)).join(""); localStorage.setItem(DEVICE_KEY, id); }
    return id;
  } catch (e) { return "d-session"; }
}
const DEVICE = deviceId();

const isAdmin = (u) => u && u.role === "admin";

export const MAX_PHOTOS_PER_MACHINE = MAX_PHOTOS;

export const storeLocal = {
  async listMachines() { return db.machines.map((m) => ({ ...m })); },

  async saveMachine(user, machine) {
    if (!isAdmin(user)) throw new Error("admin-only");
    const m = { ...machine, photos: (machine.photos || []).slice(0, MAX_PHOTOS) };
    if (!m.id) {
      m.id = slug(m.name) + "-" + Math.random().toString(36).slice(2, 6);
      m.createdAt = new Date().toISOString();
      db.machines.push(m);
    } else {
      const i = db.machines.findIndex((x) => x.id === m.id);
      if (i >= 0) db.machines[i] = m; else db.machines.push(m);
    }
    if (!persist()) throw new Error("storage-full");
    return { ...m };
  },

  async deleteMachine(user, id) {
    if (!isAdmin(user)) throw new Error("admin-only");
    db.machines = db.machines.filter((m) => m.id !== id);
    for (const k of Object.keys(db.ratings)) if (k.startsWith(id + "|")) delete db.ratings[k];
    persist();
  },

  // Eine Bewertung pro Gerät und Automat. Erneutes Bewerten überschreibt.
  async setRating(machineId, stars, text = "") {
    const s = Math.max(1, Math.min(5, Math.round(stars)));
    const key = machineId + "|" + DEVICE;
    const prev = db.ratings[key];
    db.ratings[key] = { stars: s, text: String(text).trim().slice(0, 1000), at: prev?.at || new Date().toISOString(), editedAt: prev ? new Date().toISOString() : null };
    persist();
    return { isUpdate: Boolean(prev) };
  },
  // Alle Bewertungen eines Automaten, neueste zuerst
  reviews(machineId) {
    return Object.entries(db.ratings)
      .filter(([k]) => k.split("|")[0] === machineId)
      .map(([k, v]) => ({ ...v, text: v.text || "", mine: k.split("|")[1] === DEVICE }))
      .sort((a, b) => (b.editedAt || b.at).localeCompare(a.editedAt || a.at));
  },
  async removeRating(machineId) {
    delete db.ratings[machineId + "|" + DEVICE];
    persist();
  },
  ratingSummary(machineId) {
    let sum = 0, count = 0, mine = 0;
    for (const [k, v] of Object.entries(db.ratings)) {
      const [mid, did] = k.split("|");
      if (mid !== machineId) continue;
      sum += v.stars; count++;
      if (did === DEVICE) mine = v.stars;
    }
    const own = db.ratings[machineId + "|" + DEVICE];
    return { avg: count ? sum / count : 0, count, mine, mineText: own?.text || "" };
  },

  // Produktwünsche: jeder darf wünschen, eine Stimme pro Gerät und Wunsch.
  wishes() {
    return db.wishes
      .map((w) => ({ ...w, votes: w.voters.length, mine: w.voters.includes(DEVICE) }))
      .sort((a, b) => b.votes - a.votes || b.at.localeCompare(a.at));
  },
  addWish(product, machineId) {
    const name = product.trim().slice(0, 80);
    const existing = db.wishes.find((w) => w.product.toLowerCase() === name.toLowerCase() && (w.machineId || "") === (machineId || ""));
    if (existing) { if (!existing.voters.includes(DEVICE)) existing.voters.push(DEVICE); }
    else db.wishes.push({ id: "w" + Date.now(), product: name, machineId: machineId || "", voters: [DEVICE], at: new Date().toISOString() });
    persist();
  },
  toggleVote(id) {
    const w = db.wishes.find((x) => x.id === id);
    if (!w) return;
    const i = w.voters.indexOf(DEVICE);
    if (i >= 0) w.voters.splice(i, 1); else w.voters.push(DEVICE);
    if (!w.voters.length) db.wishes = db.wishes.filter((x) => x !== w);
    persist();
  },
  deleteWish(user, id) {
    if (!isAdmin(user)) return;
    db.wishes = db.wishes.filter((x) => x.id !== id);
    persist();
  },

  // QR-Rabatt
  offer() { return { ...db.offer }; },
  saveOffer(user, offer) {
    if (!isAdmin(user)) throw new Error("admin-only");
    db.offer = { ...offer };
    persist();
  },

  // Treue-Status (lokal nur zur Vorschau)
  loyalty() { return structuredClone(db.loyalty || SEED_LOYALTY); },
  saveLoyalty(user, loyalty) { if (!isAdmin(user)) throw new Error("admin-only"); db.loyalty = structuredClone(loyalty); persist(); },
  async myPurchases() { return null; },
  async customerStats() { throw new Error("unsupported"); },
  async customers() { throw new Error("unsupported"); },
  async adjustPurchases() { throw new Error("unsupported"); },

  resetLocal() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    db = load();
  },
};

function slug(s) {
  return (s || "automat").toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "automat";
}
