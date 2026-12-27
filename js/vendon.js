// ============================================================
//  VENDON-SCHNITTSTELLE: Bestand und Preise live aus dem Automaten
// ============================================================
//
// Vendon -> Boxry-Server (holt alle 30 Minuten den Bestand) -> diese App.
// Der Vendon-Schlüssel liegt nur auf dem Server, nie hier im Browser-Code.
//
// Der Server liefert je Automat:
//    {
//      updatedAt: "2026-12-27T23:18:41+01:00",
//      products: [
//        { name: "Coca Cola", size: "", group: "drinks", price: 3.5, priceVaries: false, stock: 5 },
//      ]
//    }
// priceVaries: Das Produkt liegt in mehreren Fächern mit verschiedenen Preisen, price ist der kleinste.
// stock: null, wenn Vendon keine Stückzahl kennt.
//
// Neuer Automat: Vendon-Geräte-ID im Admin-Formular eintragen oder in config.js
// unter VENDON.MACHINES. Ist der Server nicht erreichbar oder der Bestand zu alt,
// zeigt die App die von Hand gepflegte Liste.

const CACHE_MS = 2 * 60 * 1000;
const TIMEOUT_MS = 6000;

const cfg = () => window.BOXRY_CONFIG?.VENDON || {};
const cache = new Map(); // Vendon-ID -> { at, data }

export const vendon = {
  isConnected() {
    return Boolean(cfg().ENABLED && cfg().PROXY_URL);
  },

  /** Vendon-Geräte-ID eines Automaten ("" = nicht verbunden) */
  idFor(machine) {
    return String(machine?.vendonId || cfg().MACHINES?.[machine?.id] || "").trim();
  },

  /** Zuletzt geladener Bestand, ohne Abruf */
  cached(vendonMachineId) {
    return cache.get(vendonMachineId)?.data || null;
  },

  /** @returns {Promise<null | {updatedAt:string, products:Array}>} */
  async fetchLive(vendonMachineId) {
    if (!this.isConnected() || !vendonMachineId) return null;
    const hit = cache.get(vendonMachineId);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`${cfg().PROXY_URL}/machines/${encodeURIComponent(vendonMachineId)}/stock`, { signal: ctrl.signal });
      if (!res.ok) throw new Error("Vendon-Bestand nicht verfügbar (" + res.status + ")");
      const data = await res.json();
      cache.set(vendonMachineId, { at: Date.now(), data });
      return data;
    } catch (e) {
      cache.delete(vendonMachineId); // lieber die gepflegte Liste als einen veralteten Bestand
      throw e;
    } finally { clearTimeout(timer); }
  },

  /** Bestand aller verbundenen Automaten laden, Fehler einzelner Automaten sind egal */
  async preload(machines) {
    if (!this.isConnected()) return;
    await Promise.allSettled(machines.map((m) => this.fetchLive(this.idFor(m))));
  },
};
