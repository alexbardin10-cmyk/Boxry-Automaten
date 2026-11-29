// Orts- und Adresssuche (ohne Key):
//  1. Photon (komoot, OpenStreetMap) – schnell, gut für Vorschläge beim Tippen
//  2. Nominatim (OpenStreetMap) – Ersatz, falls Photon nichts findet oder nicht erreichbar ist
// Mit Google-Key kann hier später die Google Places API genutzt werden.

const PHOTON = "https://photon.komoot.io/api/";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";

function withTimeout(ms) {
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

function kindOf(type) {
  if (["city", "town", "village", "municipality", "hamlet"].includes(type)) return "city";
  if (["house", "building", "street", "road", "residential"].includes(type)) return "address";
  return "place";
}

async function photon(q, { types, near }) {
  const url = new URL(PHOTON);
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "6");
  const lang = (navigator.language || "en").slice(0, 2);
  if (["de", "en", "fr", "it"].includes(lang)) url.searchParams.set("lang", lang);
  if (near) { url.searchParams.set("lat", near.lat.toFixed(4)); url.searchParams.set("lon", near.lng.toFixed(4)); }
  if (types === "city") ["place:city", "place:town", "place:village"].forEach((t) => url.searchParams.append("osm_tag", t));
  const res = await fetch(url, { signal: withTimeout(6000) });
  if (!res.ok) throw new Error("photon " + res.status);
  const data = await res.json();
  return data.features.map((f) => {
    const p = f.properties;
    const kind = kindOf(p.type || p.osm_value);
    const street = [p.street || (p.type === "street" ? p.name : ""), p.housenumber].filter(Boolean).join(" ");
    const city = p.city || p.town || p.village || (kind === "city" ? p.name : "") || p.county || "";
    const ext = p.extent; // [minLon, maxLat, maxLon, minLat]
    const title = kind === "city" ? p.name : street || p.name || city;
    const subtitle = (kind === "city" ? [p.state, p.country] : [[p.postcode, city].filter(Boolean).join(" "), p.country]).filter(Boolean).join(", ");
    return {
      kind, title, subtitle,
      lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0],
      bounds: ext ? [[ext[0], ext[3]], [ext[2], ext[1]]] : null,
      street, zip: p.postcode || "", city,
    };
  });
}

async function nominatim(q, { types }) {
  const url = new URL(NOMINATIM);
  url.searchParams.set("q", q);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "6");
  url.searchParams.set("accept-language", navigator.language || "de");
  if (types === "city") url.searchParams.set("featureType", "city");
  const res = await fetch(url, { signal: withTimeout(8000) });
  if (!res.ok) throw new Error("nominatim " + res.status);
  const data = await res.json();
  return data.map((r) => {
    const a = r.address || {};
    const kind = kindOf(r.addresstype || r.type);
    const street = [a.road || a.pedestrian || a.footway, a.house_number].filter(Boolean).join(" ");
    const city = a.city || a.town || a.village || a.municipality || "";
    const bb = r.boundingbox; // [south, north, west, east]
    return {
      kind,
      title: kind === "city" ? (r.name || city) : street || r.name || r.display_name.split(",")[0],
      subtitle: kind === "city" ? [a.state, a.country].filter(Boolean).join(", ") : [[a.postcode, city].filter(Boolean).join(" "), a.country].filter(Boolean).join(", "),
      lat: +r.lat, lng: +r.lon,
      bounds: bb ? [[+bb[2], +bb[0]], [+bb[3], +bb[1]]] : null,
      street, zip: a.postcode || "", city,
    };
  });
}

function dedupe(list) {
  const seen = new Set();
  return list.filter((r) => {
    const k = (r.title + "|" + r.subtitle).toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}

/**
 * @param {string} query
 * @param {{types?: "all"|"city", near?: {lat:number,lng:number}, thorough?: boolean}} opts
 *   thorough: bei 0 Treffern zusätzlich Nominatim fragen (z. B. für exakte Adressen)
 */
export async function geocode(query, { types = "all", near, thorough = false } = {}) {
  const q = query.trim();
  if (q.length < 2) return [];
  let results = [];
  let photonFailed = false;
  try { results = await photon(q, { types, near }); }
  catch (e) { photonFailed = true; console.warn("Photon nicht erreichbar", e); }
  if (!results.length && (thorough || photonFailed)) {
    results = await nominatim(q, { types }); // wirft, wenn auch das nicht geht
  }
  return dedupe(results);
}
