// Kartenschicht mit zwei austauschbaren Anbietern:
//  - Google Maps (sobald GOOGLE_MAPS_API_KEY in config.js steht)
//  - MapLibre + OpenFreeMap (kostenlos, ohne Key) als Standard
// Die App spricht nur mit der Schnittstelle unten, nie direkt mit einem Anbieter.

const MACHINE_GLYPH = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="2.5" width="15" height="19" rx="2.2"/><rect x="7" y="5" width="7" height="9.5" rx="1"/><path d="M7 8.2h7M7 11.3h7M7.5 18h6"/><circle cx="16.9" cy="6.2" r=".8" fill="currentColor" stroke="none"/><circle cx="16.9" cy="8.8" r=".8" fill="currentColor" stroke="none"/><circle cx="16.9" cy="11.4" r=".8" fill="currentColor" stroke="none"/></svg>`;

function markerEl(m) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "pin";
  el.setAttribute("aria-label", `${m.name}, ${m.street}`);
  el.innerHTML = `<span class="pin-dot">${MACHINE_GLYPH}</span><span class="pin-label">${escapeHtml(m.name)}</span>`;
  return el;
}

function draftEl() {
  const el = document.createElement("div");
  el.className = "pin pin-draft";
  el.innerHTML = `<span class="pin-dot">${MACHINE_GLYPH}</span><span class="pin-label">New location</span>`;
  return el;
}

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export async function createMap(container, opts) {
  const key = window.BOXRY_CONFIG?.GOOGLE_MAPS_API_KEY;
  if (key) {
    try { return await createGoogleMap(container, opts, key); }
    catch (e) { console.warn("Google Maps konnte nicht laden, nutze OpenStreetMap", e); }
  }
  return createLibreMap(container, opts);
}

// ---------------------------------------------------------------- MapLibre
async function createLibreMap(container, { center, zoom, onMapClick, onMoveEnd }) {
  const map = new maplibregl.Map({
    container,
    style: "https://tiles.openfreemap.org/styles/positron",
    center: [center.lng, center.lat],
    zoom,
    attributionControl: false,
    pitchWithRotate: false,
    dragRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

  map.on("style.load", () => softenStyle(map));
  map.on("click", (e) => onMapClick?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
  map.on("moveend", () => onMoveEnd?.());

  const markers = new Map();
  let draft = null;
  let selectedId = null;

  return {
    provider: "openstreetmap",
    setMachines(list, onSelect) {
      for (const mk of markers.values()) mk.remove();
      markers.clear();
      for (const m of list) {
        const el = markerEl(m);
        el.addEventListener("click", (ev) => { ev.stopPropagation(); onSelect(m.id); });
        const mk = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([m.lng, m.lat]).addTo(map);
        markers.set(m.id, mk);
      }
      this.select(selectedId);
    },
    select(id) {
      selectedId = id;
      for (const [mid, mk] of markers) mk.getElement().classList.toggle("is-selected", mid === id);
    },
    flyTo({ lat, lng, zoom: z }, padding) {
      const opts = { center: [lng, lat], zoom: z ?? Math.max(map.getZoom(), 15), speed: 1.4, essential: true };
      if (padding) opts.padding = padding; // padding: undefined lässt MapLibre abstürzen
      map.flyTo(opts);
    },
    fitBounds(b, padding) {
      map.fitBounds(b, { padding: padding || 60, maxZoom: 13, duration: 900 });
    },
    contains(lat, lng) { return map.getBounds().contains([lng, lat]); },
    center() { const c = map.getCenter(); return { lat: c.lat, lng: c.lng }; },
    zoomBy(d) { map.easeTo({ zoom: map.getZoom() + d, duration: 250 }); },
    setDraft(pos, onDrag) {
      if (draft) { draft.remove(); draft = null; }
      if (!pos) return;
      draft = new maplibregl.Marker({ element: draftEl(), anchor: "bottom", draggable: true }).setLngLat([pos.lng, pos.lat]).addTo(map);
      draft.on("dragend", () => { const p = draft.getLngLat(); onDrag?.({ lat: p.lat, lng: p.lng }); });
    },
    resize() { map.resize(); },
  };
}

// Ruhigerer Kartenstil: weniger POI-Rauschen, leicht kühle Töne.
function softenStyle(map) {
  const style = map.getStyle();
  for (const layer of style.layers) {
    const id = layer.id;
    try {
      if (/poi/.test(id)) map.setLayoutProperty(id, "visibility", "none");
      if (layer.type === "fill" && /water/.test(id)) map.setPaintProperty(id, "fill-color", "#cfe6f2");
      if (layer.type === "fill" && /park|landcover_wood|landuse_park|grass/.test(id)) map.setPaintProperty(id, "fill-color", "#e1f0e0");
      if (layer.type === "background") map.setPaintProperty(id, "background-color", "#f4f5f3");
    } catch (e) {}
  }
}

// ---------------------------------------------------------------- Google
function loadGoogle(key) {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=de&region=DE&callback=__boxryGmaps`;
    s.async = true;
    window.__boxryGmaps = () => resolve();
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function createGoogleMap(container, { center, zoom, onMapClick, onMoveEnd }, key) {
  await loadGoogle(key);
  const { Map: GMap } = await google.maps.importLibrary("maps");
  const { AdvancedMarkerElement } = await google.maps.importLibrary("marker");
  const map = new GMap(container, {
    center, zoom,
    mapId: window.BOXRY_CONFIG.GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
    disableDefaultUI: true,
    clickableIcons: false,
    gestureHandling: "greedy",
  });
  map.addListener("click", (e) => onMapClick?.({ lat: e.latLng.lat(), lng: e.latLng.lng() }));
  map.addListener("idle", () => onMoveEnd?.());

  const markers = new Map();
  let draft = null, selectedId = null;

  return {
    provider: "google",
    setMachines(list, onSelect) {
      for (const mk of markers.values()) mk.map = null;
      markers.clear();
      for (const m of list) {
        const el = markerEl(m);
        const mk = new AdvancedMarkerElement({ map, position: { lat: m.lat, lng: m.lng }, content: el, title: m.name });
        mk.addListener("click", () => onSelect(m.id));
        markers.set(m.id, mk);
      }
      this.select(selectedId);
    },
    select(id) {
      selectedId = id;
      for (const [mid, mk] of markers) mk.content.classList.toggle("is-selected", mid === id);
    },
    flyTo({ lat, lng, zoom: z }) { map.panTo({ lat, lng }); map.setZoom(z ?? Math.max(map.getZoom(), 15)); },
    fitBounds(b, padding) {
      map.fitBounds({ west: b[0][0], south: b[0][1], east: b[1][0], north: b[1][1] }, padding || 60);
      google.maps.event.addListenerOnce(map, "idle", () => { if (map.getZoom() > 13) map.setZoom(13); });
    },
    contains(lat, lng) { return map.getBounds()?.contains({ lat, lng }) ?? true; },
    center() { const c = map.getCenter(); return { lat: c.lat(), lng: c.lng() }; },
    zoomBy(d) { map.setZoom(map.getZoom() + d); },
    setDraft(pos, onDrag) {
      if (draft) { draft.map = null; draft = null; }
      if (!pos) return;
      draft = new AdvancedMarkerElement({ map, position: pos, content: draftEl(), gmpDraggable: true });
      draft.addListener("dragend", () => { const p = draft.position; onDrag?.({ lat: typeof p.lat === "function" ? p.lat() : p.lat, lng: typeof p.lng === "function" ? p.lng() : p.lng }); });
    },
    resize() {},
  };
}
