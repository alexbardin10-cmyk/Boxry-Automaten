// ============================================================
//  VENDON-SCHNITTSTELLE  (noch leer – wird nach API-Kauf befüllt)
// ============================================================
//
// Ziel: pro Automat live anzeigen, wie viele Stück je Produkt noch da sind
// und was es aktuell kostet.
//
// So wird es angeschlossen:
// 1. Jeder Automat bekommt im Admin-Formular seine Vendon-Geräte-ID.
// 2. Ein kleiner Proxy (z. B. Supabase Edge Function) hält den Vendon-API-Key
//    geheim und ruft die Vendon-API auf. Der Browser fragt nur den Proxy.
// 3. fetchLive() unten liefert dieses Format zurück:
//
//    {
//      updatedAt: "2026-11-29T17:40:00Z",
//      products: [
//        { sku: "...", name: "Coca-Cola", size: "0,5 l", price: 2.5, stock: 7, capacity: 10 },
//      ]
//    }
//
// Die Oberfläche (Sortiment-Ansicht) zeigt dann Bestand und Preis aus Vendon
// statt der manuell gepflegten Liste.

const cfg = () => window.BOXRY_CONFIG?.VENDON || {};

export const vendon = {
  isConnected() {
    return Boolean(cfg().ENABLED && cfg().PROXY_URL);
  },

  /** @returns {Promise<null | {updatedAt:string, products:Array}>} */
  async fetchLive(vendonMachineId) {
    if (!this.isConnected() || !vendonMachineId) return null;
    // TODO(Vendon): Endpunkt und Feldnamen nach Vendon-Dokumentation anpassen.
    const res = await fetch(`${cfg().PROXY_URL}/machines/${encodeURIComponent(vendonMachineId)}/stock`);
    if (!res.ok) throw new Error("Vendon nicht erreichbar");
    return res.json();
  },
};
