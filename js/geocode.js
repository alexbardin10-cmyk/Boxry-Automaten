// Orts- und Adresssuche über Photon (OpenStreetMap, ohne Key).
// Mit Google-Key kann hier später die Google Places API genutzt werden.

const BASE = "https://photon.komoot.io/api/";

function label(p) {
  const street = [p.street, p.housenumber].filter(Boolean).join(" ");
  const place = [p.postcode, p.city || p.town || p.village].filter(Boolean).join(" ");
  if (p.type === "city" || p.osm_value === "city" || p.osm_value === "town" || p.osm_value === "village") {
    return { title: p.name, subtitle: [p.state, p.country].filter(Boolean).join(", "), kind: "city" };
  }
  if (p.type === "house" || street) {
    return { title: street || p.name, subtitle: [place, p.country].filter(Boolean).join(", "), kind: "address" };
  }
  return { title: p.name, subtitle: [place || p.state, p.country].filter(Boolean).join(", "), kind: "place" };
}

export async function geocode(query, { types = "all", near } = {}) {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = new URL(BASE);
  url.searchParams.set("q", q);
  url.searchParams.set("lang", "de");
  url.searchParams.set("limit", "6");
  if (near) { url.searchParams.set("lat", near.lat); url.searchParams.set("lon", near.lng); }
  if (types === "city") {
    ["place:city", "place:town", "place:village"].forEach((t) => url.searchParams.append("osm_tag", t));
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error("Suche nicht erreichbar");
  const data = await res.json();
  const seen = new Set();
  return data.features.map((f) => {
    const p = f.properties;
    const l = label(p);
    const ext = p.extent; // [minLon, maxLat, maxLon, minLat]
    return {
      ...l,
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
      bounds: ext ? [[ext[0], ext[3]], [ext[2], ext[1]]] : null,
      street: [p.street, p.housenumber].filter(Boolean).join(" "),
      zip: p.postcode || "",
      city: p.city || p.town || p.village || (l.kind === "city" ? p.name : ""),
    };
  }).filter((r) => {
    const k = r.title + "|" + r.subtitle;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}
