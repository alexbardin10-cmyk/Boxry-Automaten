// Datenschicht mit Supabase: alle Besucher sehen denselben Stand.
// Lesen geht in einen Zwischenspeicher (cache), damit die Oberfläche schnell bleibt.
import { supa, deviceId } from "./supa.js";
import { SEED_OFFER, SEED_LOYALTY } from "./seed.js";

const MAX_PHOTOS = 5;
const DEVICE = deviceId();

const cache = { machines: [], reviews: [], wishes: [], myVotes: new Set(), myRatings: new Map(), author: "", offer: SEED_OFFER, loyalty: SEED_LOYALTY };

async function sb() { return supa(); }
function check({ error }) { if (error) throw error; }

async function loadMachines() {
  const c = await sb();
  const res = await c.from("machines").select("*").order("created_at");
  check(res);
  cache.machines = res.data.map((r) => ({ ...r.data, id: r.id, createdAt: r.created_at, tenantId: r.tenant_id || null }));
}
async function loadReviews() {
  const c = await sb();
  const res = await c.from("reviews_public").select("*").order("created_at", { ascending: false });
  check(res);
  cache.reviews = res.data;
}
async function loadWishes() {
  const c = await sb();
  const res = await c.from("wishes_public").select("*");
  check(res);
  cache.wishes = res.data;
}
async function loadMine() {
  const c = await sb();
  const res = await c.rpc("my_activity", { p_device: DEVICE });
  check(res);
  cache.author = res.data.author;
  cache.myVotes = new Set(res.data.votes || []);
  cache.myRatings = new Map((res.data.ratings || []).map((r) => [r.machine_id, r]));
}
async function loadOffer() {
  const c = await sb();
  const res = await c.from("settings").select("key,value").in("key", ["offer", "loyalty"]);
  check(res);
  for (const r of res.data) {
    if (r.key === "offer" && r.value) cache.offer = r.value;
    if (r.key === "loyalty" && r.value?.tiers) cache.loyalty = r.value;
  }
}

// Foto (data:-URL) in den Storage laden, öffentliche URL zurück
async function uploadPhoto(machineId, dataUrl, i) {
  const c = await sb();
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${machineId}/${Date.now()}-${i}.jpg`;
  check(await c.storage.from("photos").upload(path, blob, { contentType: "image/jpeg", upsert: false }));
  return c.storage.from("photos").getPublicUrl(path).data.publicUrl;
}

function slug(s) {
  return (s || "automat").toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "automat";
}

export const storeSupabase = {
  mode: "supabase",

  async init() {
    await Promise.all([loadMachines(), loadReviews(), loadWishes(), loadMine(), loadOffer()]);
  },
  async refresh() { await this.init(); },

  async listMachines() { return cache.machines.map((m) => ({ ...m })); },

  async saveMachine(user, machine) {
    if (user?.role !== "admin") throw new Error("admin-only");
    const isNew = !machine.id;
    const id = machine.id || slug(machine.name) + "-" + Math.random().toString(36).slice(2, 6);
    const photos = [];
    for (const [i, p] of (machine.photos || []).slice(0, MAX_PHOTOS).entries()) {
      photos.push(p.startsWith("data:") ? await uploadPhoto(id, p, i) : p);
    }
    const { id: _drop, createdAt, tenantId, ...rest } = machine;
    const data = { ...rest, photos };
    const c = await sb();
    const row = { id, data, updated_at: new Date().toISOString() };
    if (isNew && user.tenantId) row.tenant_id = user.tenantId; // neuer Automat gehört dem Betreiber
    check(await c.from("machines").upsert(row));
    // Entfernte Fotos auch im Storage löschen
    if (!isNew) {
      const old = cache.machines.find((m) => m.id === id)?.photos || [];
      const gone = old.filter((u) => !photos.includes(u)).map((u) => u.split("/photos/")[1]).filter(Boolean);
      if (gone.length) await c.storage.from("photos").remove(gone);
    }
    await loadMachines();
    return { ...data, id, tenantId: tenantId || (isNew ? user.tenantId || null : null) };
  },

  async deleteMachine(user, id) {
    if (user?.role !== "admin") throw new Error("admin-only");
    const c = await sb();
    const photos = (cache.machines.find((m) => m.id === id)?.photos || []).map((u) => u.split("/photos/")[1]).filter(Boolean);
    check(await c.from("machines").delete().eq("id", id));
    if (photos.length) await c.storage.from("photos").remove(photos);
    await Promise.all([loadMachines(), loadReviews()]);
  },

  async setRating(machineId, stars, text = "") {
    const c = await sb();
    const res = await c.rpc("upsert_rating", { p_machine: machineId, p_device: DEVICE, p_stars: stars, p_text: text.trim() });
    check(res);
    await Promise.all([loadReviews(), loadMine()]);
    return { isUpdate: Boolean(res.data) };
  },
  async removeRating(machineId) {
    const c = await sb();
    check(await c.rpc("delete_rating", { p_machine: machineId, p_device: DEVICE }));
    await Promise.all([loadReviews(), loadMine()]);
  },
  reviews(machineId) {
    return cache.reviews.filter((r) => r.machine_id === machineId)
      .map((r) => ({ stars: r.stars, text: r.text, at: r.created_at, editedAt: r.edited_at, mine: r.author === cache.author }));
  },
  ratingSummary(machineId) {
    const list = cache.reviews.filter((r) => r.machine_id === machineId);
    const sum = list.reduce((a, r) => a + r.stars, 0);
    const own = cache.myRatings.get(machineId);
    return { avg: list.length ? sum / list.length : 0, count: list.length, mine: own?.stars || 0, mineText: own?.text || "" };
  },

  wishes() {
    return cache.wishes
      .map((w) => ({ id: w.id, product: w.product, machineId: w.machine_id || "", at: w.created_at, votes: w.votes, mine: cache.myVotes.has(w.id) }))
      .sort((a, b) => b.votes - a.votes || b.at.localeCompare(a.at));
  },
  async addWish(product, machineId) {
    const c = await sb();
    check(await c.rpc("add_wish", { p_product: product.trim().slice(0, 80), p_machine: machineId || "", p_device: DEVICE }));
    await Promise.all([loadWishes(), loadMine()]);
  },
  async toggleVote(id) {
    const c = await sb();
    check(await c.rpc("toggle_vote", { p_wish: id, p_device: DEVICE }));
    await Promise.all([loadWishes(), loadMine()]);
  },
  async deleteWish(user, id) {
    if (user?.role !== "admin") return;
    const c = await sb();
    check(await c.from("wishes").delete().eq("id", id));
    await loadWishes();
  },

  offer() { return { ...cache.offer }; },
  async saveOffer(user, offer) {
    if (user?.role !== "admin") throw new Error("admin-only");
    const c = await sb();
    check(await c.from("settings").upsert({ key: "offer", value: offer }));
    cache.offer = { ...offer };
  },

  // Treue-Status
  loyalty() { return structuredClone(cache.loyalty); },
  async saveLoyalty(user, loyalty) {
    if (!user?.superAdmin) throw new Error("admin-only");
    const c = await sb();
    check(await c.from("settings").upsert({ key: "loyalty", value: loyalty }));
    cache.loyalty = structuredClone(loyalty);
  },
  /** Anzahl Käufe des angemeldeten Kunden (null, wenn noch nicht eingerichtet) */
  async myPurchases() {
    const c = await sb();
    const r = await c.rpc("my_loyalty");
    return r.error ? null : r.data?.purchases ?? 0;
  },

  // Kundenübersicht (nur Super-Admin; die Datenbank prüft das selbst)
  async customerStats() {
    const c = await sb();
    const r = await c.rpc("admin_customer_stats");
    check(r); return r.data;
  },
  async customers(search = "", limit = 50, offset = 0) {
    const c = await sb();
    const r = await c.rpc("admin_customers", { p_search: search, p_limit: limit, p_offset: offset });
    check(r); return r.data;
  },
  async adjustPurchases(userId, count) {
    const c = await sb();
    const r = await c.rpc("admin_adjust_purchases", { p_user: userId, p_count: count });
    check(r); return r.data;
  },

  resetLocal() {},
};
