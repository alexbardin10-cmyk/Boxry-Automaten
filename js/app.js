import { createMap, escapeHtml as esc } from "./map.js";
import { store, MAX_PHOTOS_PER_MACHINE } from "./store.js";
import { auth } from "./auth.js";
import { geocode } from "./geocode.js";
import { vendon } from "./vendon.js";

const cfg = window.BOXRY_CONFIG;
const $ = (s, r = document) => r.querySelector(s);
const isMobile = () => matchMedia("(max-width: 760px)").matches;

const CATEGORIES = { snacks: "Snacks", getraenke: "Getränke", kombi: "Snacks & Getränke" };
const PRODUCT_GROUPS = ["Getränke", "Snacks", "Protein & Fitness", "Sonstiges"];

const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  door: '<svg viewBox="0 0 24 24"><path d="M5 21h14M7 21V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V21"/><circle cx="14" cy="12" r=".9" fill="currentColor"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  route: '<svg viewBox="0 0 24 24"><path d="M20 4L4 11l7 2 2 7z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M6 12H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1"/></svg>',
  basket: '<svg viewBox="0 0 24 24"><path d="M4 9h16l-1.5 10.2a2 2 0 0 1-2 1.8h-9a2 2 0 0 1-2-1.8z"/><path d="M8.5 9l3-5.5M15.5 9l-3-5.5"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M10 11v6M14 11v6M6 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5h6V7"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2.5h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.5" r="3.3"/></svg>',
  city: '<svg viewBox="0 0 24 24"><path d="M3.5 21h17M5 21V9l5-3v15M10 21V4l9 4v13M13 10h3M13 13.5h3M13 17h3"/></svg>',
  live: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2.5-6 5 12 2.5-6h4"/></svg>',
  machine: '<svg viewBox="0 0 24 24"><rect x="4.5" y="2.5" width="15" height="19" rx="2.2"/><rect x="7" y="5" width="7" height="9.5" rx="1"/><path d="M7 8.2h7M7 11.3h7M7.5 18h6"/><circle cx="16.9" cy="6.2" r=".8" fill="currentColor" stroke="none"/><circle cx="16.9" cy="8.8" r=".8" fill="currentColor" stroke="none"/><circle cx="16.9" cy="11.4" r=".8" fill="currentColor" stroke="none"/></svg>',
  logout: '<svg viewBox="0 0 24 24"><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 8l-4 4 4 4M6 12h10"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>',
  locate: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5"/><circle cx="12" cy="12" r="7"/></svg>',
};

const state = {
  machines: [],
  filter: "all",
  selectedId: null,
  map: null,
};

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const num1 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// ============================================================ Start
init();

async function init() {
  state.machines = await store.listMachines();

  try {
    state.map = await createMap($("#map"), {
      center: cfg.START_CENTER,
      zoom: cfg.START_ZOOM,
      onMapClick: handleMapClick,
      onMoveEnd: () => { if (!state.selectedId) renderList(); },
    });
  } catch (e) {
    console.error(e);
    toast("Die Karte konnte nicht geladen werden.");
  }
  refreshMarkers();
  bindChrome();
  renderAccountButton();
  auth.onChange(() => { renderAccountButton(); rerender(); });

  const fromHash = location.hash.match(/^#automat-(.+)$/);
  if (fromHash && state.machines.some((m) => m.id === fromHash[1])) openDetail(fromHash[1], { fly: true });
  else renderList();
}

function refreshMarkers() {
  state.map?.setMachines(filtered(), (id) => openDetail(id, { fly: true }));
}

function filtered() {
  return state.machines.filter((m) => state.filter === "all" || m.category === state.filter || (m.category === "kombi" && state.filter !== "all"));
}

function rerender() {
  $("#fab-add").hidden = !auth.isAdmin();
  if (state.selectedId) renderDetail(state.machines.find((m) => m.id === state.selectedId));
  else renderList();
}

// ============================================================ Liste
function renderList() {
  const view = $("#view-list");
  $("#view-detail").hidden = true;
  view.hidden = false;
  const all = filtered();
  const inView = state.map ? all.filter((m) => state.map.contains(m.lat, m.lng)) : all;
  const center = state.map?.center() || cfg.START_CENTER;
  inView.sort((a, b) => dist(center, a) - dist(center, b));

  const chips = [["all", "Alle"], ["snacks", "Snacks"], ["getraenke", "Getränke"]]
    .map(([k, l]) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${state.filter === k}">${l}</button>`).join("");

  const title = inView.length === 1 ? "1 Automat in der Nähe" : `${inView.length} Automaten in der Nähe`;

  view.innerHTML = `
    <div class="list-head">
      <div>
        <h1 class="list-title">${inView.length ? title : "Boxry Automaten"}</h1>
        <p class="list-sub">${inView.length ? "Im aktuellen Kartenausschnitt" : "Hier steht noch kein Automat"}</p>
      </div>
    </div>
    <div class="chips" role="group" aria-label="Filter">${chips}</div>
    ${inView.length ? `<div class="cards">${inView.map(cardHtml).join("")}</div>` : `
      <div class="empty">
        <strong>Kein Automat in diesem Bereich</strong>
        <span>Boxry wächst. Insgesamt gibt es ${all.length} ${all.length === 1 ? "Standort" : "Standorte"}.</span>
        <button type="button" class="btn btn-dark btn-sm" id="show-all">Alle Standorte zeigen</button>
      </div>`}
  `;
  view.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
    state.filter = b.dataset.filter; refreshMarkers(); renderList();
  }));
  view.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => openDetail(b.dataset.open, { fly: true })));
  $("#show-all", view)?.addEventListener("click", fitAll);
}

function cardHtml(m) {
  const r = store.ratingSummary(m.id, auth.user());
  return `
  <button type="button" class="card" data-open="${esc(m.id)}">
    <div class="card-thumb">${m.photos?.[0] ? `<img src="${m.photos[0]}" alt="">` : placeholderArt()}</div>
    <div class="card-body">
      <div class="card-title">${esc(m.name)}</div>
      <div class="card-addr">${esc(m.street)}, ${esc(m.city)}</div>
      <div class="card-meta">
        <span class="tag">${CATEGORIES[m.category] || "Automat"}</span>
        ${r.count ? `<span class="rating-inline">${I.star}${num1.format(r.avg)}</span>` : `<span style="color:var(--muted)">Neu</span>`}
        <span class="dot-sep"></span><span>${(m.products || []).length} Produkte</span>
      </div>
    </div>
  </button>`;
}

function placeholderArt() { return `<div class="placeholder-art">${I.machine}</div>`; }

function fitAll() {
  const all = filtered();
  if (!all.length || !state.map) return;
  if (all.length === 1) { state.map.flyTo({ lat: all[0].lat, lng: all[0].lng, zoom: 14 }); return; }
  const lats = all.map((m) => m.lat), lngs = all.map((m) => m.lng);
  state.map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], mapPadding());
}

function mapPadding() {
  return isMobile()
    ? { top: 90, bottom: Math.round(innerHeight * 0.5), left: 40, right: 40 }
    : { top: 60, bottom: 60, left: 408 + 60, right: 80 };
}

// ============================================================ Detail
function openDetail(id, { fly } = {}) {
  const m = state.machines.find((x) => x.id === id);
  if (!m) return;
  state.selectedId = id;
  state.map?.select(id);
  history.replaceState(null, "", "#automat-" + id);
  renderDetail(m);
  setSnap(isMobile() ? "half" : null);
  if (fly && state.map) state.map.flyTo({ lat: m.lat, lng: m.lng, zoom: 15.5 }, mapPadding());
}

function closeDetail() {
  state.selectedId = null;
  state.map?.select(null);
  history.replaceState(null, "", location.pathname + location.search);
  renderList();
  setSnap("peek");
}

function renderDetail(m) {
  if (!m) return closeDetail();
  const view = $("#view-detail");
  $("#view-list").hidden = true;
  view.hidden = false;
  const user = auth.user();
  const r = store.ratingSummary(m.id, user);
  const photos = m.photos || [];
  const addr = `${m.street}, ${m.zip} ${m.city}`.replace(/\s+,/, ",");

  view.innerHTML = `
    <div class="detail-top">
      <button type="button" class="back-btn" id="d-back">${I.back}Alle Automaten</button>
      <button type="button" class="round-btn" id="d-share" aria-label="Link teilen">${I.share}</button>
    </div>

    <div class="gallery">
      ${photos.length ? `
        <div class="gallery-track" id="g-track">${photos.map((p, i) => `<img src="${p}" alt="Foto ${i + 1} von ${esc(m.name)}" loading="lazy">`).join("")}</div>
        ${photos.length > 1 ? `<div class="gallery-count" id="g-count">1 / ${photos.length}</div>` : ""}
      ` : `${placeholderArt()}<span class="gallery-note">${auth.isAdmin() ? "Noch keine Fotos. Über „Bearbeiten“ bis zu 5 hinzufügen." : "Fotos folgen"}</span>`}
    </div>

    <h1 class="d-title">${esc(m.name)}</h1>
    <div class="d-sub">
      <span class="tag">${CATEGORIES[m.category] || "Automat"}</span>
      ${r.count ? `<span class="rating-inline">${I.star}${num1.format(r.avg)}</span><span style="color:var(--muted)">(${r.count})</span>` : ""}
      <span class="dot-sep"></span><span>${esc(m.city)}</span>
    </div>

    <div class="d-actions">
      <button type="button" class="btn btn-dark btn-lg btn-block btn-sortiment" id="d-sortiment">
        ${I.basket}<span>Sortiment & Preise</span><span class="count">${(m.products || []).length}</span>${I.chevron}
      </button>
      <div class="d-actions-row">
        <a class="btn btn-soft" href="https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}" target="_blank" rel="noopener">${I.route}Route</a>
        <button type="button" class="btn btn-soft" id="d-copy">${I.pin}Adresse kopieren</button>
      </div>
    </div>

    <div class="d-section">
      <h2 class="d-h">Standort</h2>
      <div class="info-row">${I.pin}<div class="info-main"><strong>${esc(m.street)}</strong><span>${esc(m.zip)} ${esc(m.city)}</span></div></div>
      ${m.locationHint ? `<div class="info-row">${I.door}<div class="info-main"><strong>${esc(m.locationHint)}</strong><span>So findest du ihn</span></div></div>` : ""}
      ${m.hours ? `<div class="info-row">${I.clock}<div class="info-main"><strong>${esc(m.hours)}</strong><span>Zugang zum Automaten</span></div></div>` : ""}
    </div>

    ${m.description ? `<div class="d-section"><h2 class="d-h">Über diesen Automaten</h2><p class="d-desc">${esc(m.description)}</p></div>` : ""}

    <div class="d-section">
      <h2 class="d-h">Bewertungen</h2>
      <div class="rate-box">
        <div class="rate-summary">
          <span class="rate-big">${r.count ? num1.format(r.avg) : "–"}</span>
          <div>
            <div class="stars-static">${starsStatic(r.avg)}</div>
            <div class="rate-meta">${r.count ? `${r.count} ${r.count === 1 ? "Bewertung" : "Bewertungen"}` : "Noch keine Bewertungen"}</div>
          </div>
        </div>
        ${user ? `
          <div class="field-label">${r.mine ? "Deine Bewertung" : "Wie gefällt dir dieser Automat?"}</div>
          <div class="stars-input" role="radiogroup" aria-label="Deine Bewertung">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn${n <= r.mine ? " on" : ""}" data-star="${n}" role="radio" aria-checked="${n === r.mine}" aria-label="${n} von 5 Sternen">${I.star}</button>`).join("")}
          </div>
          <div class="rate-hint">${r.mine ? `Du kannst deine Bewertung jederzeit ändern. <button type="button" class="link-btn" id="d-unrate">Entfernen</button>` : "Eine Bewertung pro Person. Du kannst sie später ändern."}</div>
        ` : `
          <div class="rate-hint">Melde dich an, um diesen Automaten zu bewerten.</div>
          <button type="button" class="btn btn-ghost btn-sm" id="d-login" style="justify-self:start">Anmelden</button>
        `}
      </div>
    </div>

    ${auth.isAdmin() ? `
    <div class="d-section">
      <h2 class="d-h">Verwaltung</h2>
      <div class="admin-bar">
        <span class="badge-admin">ADMIN</span>
        <button type="button" class="btn btn-soft btn-sm" id="d-edit">${I.edit}Bearbeiten</button>
        <button type="button" class="btn btn-danger btn-sm" id="d-del">${I.trash}Löschen</button>
      </div>
      <div id="d-confirm"></div>
    </div>` : ""}
  `;

  $("#d-back").onclick = closeDetail;
  $("#d-sortiment").onclick = () => openSortiment(m);
  $("#d-copy").onclick = () => copyText(addr, "Adresse kopiert");
  $("#d-share").onclick = () => copyText(location.href.split("#")[0] + "#automat-" + m.id, "Link zum Automaten kopiert");
  $("#d-login")?.addEventListener("click", () => openAccount());
  $("#d-unrate")?.addEventListener("click", async () => { await store.removeRating(user, m.id); renderDetail(m); toast("Bewertung entfernt"); });
  view.querySelectorAll("[data-star]").forEach((b) => b.addEventListener("click", async () => {
    const had = r.mine;
    await store.setRating(user, m.id, +b.dataset.star);
    renderDetail(m);
    toast(had ? "Bewertung geändert" : "Danke für deine Bewertung");
  }));
  $("#d-edit")?.addEventListener("click", () => openEditor(m));
  $("#d-del")?.addEventListener("click", () => {
    $("#d-confirm").innerHTML = `<div class="confirm" style="margin-top:12px"><p>„${esc(m.name)}“ endgültig löschen?</p>
      <div class="admin-bar"><button type="button" class="btn btn-danger btn-sm" id="d-del-yes" style="background:var(--danger);color:#fff">Ja, löschen</button>
      <button type="button" class="btn btn-soft btn-sm" id="d-del-no">Abbrechen</button></div></div>`;
    $("#d-del-no").onclick = () => ($("#d-confirm").innerHTML = "");
    $("#d-del-yes").onclick = async () => {
      await store.deleteMachine(auth.user(), m.id);
      state.machines = await store.listMachines();
      refreshMarkers(); closeDetail(); toast("Automat gelöscht");
    };
  });

  const track = $("#g-track");
  if (track && photos.length > 1) {
    track.addEventListener("scroll", () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      $("#g-count").textContent = `${i + 1} / ${photos.length}`;
    }, { passive: true });
  }
  $("#panel-scroll").scrollTop = 0;
}

function starsStatic(avg) {
  return [1, 2, 3, 4, 5].map((n) => `<svg viewBox="0 0 24 24" class="${n <= Math.round(avg) ? "on" : ""}"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>`).join("");
}

// ============================================================ Sortiment
async function openSortiment(m) {
  const products = m.products || [];
  const groups = PRODUCT_GROUPS.filter((g) => products.some((p) => p.group === g));
  let live = null;
  if (vendon.isConnected() && m.vendonId) {
    try { live = await vendon.fetchLive(m.vendonId); } catch (e) { console.warn(e); }
  }
  const liveBySku = new Map((live?.products || []).map((p) => [p.name, p]));
  let active = "Alle";

  const body = () => {
    const shown = active === "Alle" ? groups : [active];
    return `
      ${live ? `<div class="vendon-note"><div class="vi">${I.live}</div><div><strong>Live aus dem Automaten</strong><span>Stand ${new Date(live.updatedAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr</span></div></div>`
      : `<div class="vendon-note"><div class="vi">${I.live}</div><div><strong>Live-Bestand folgt</strong><span>Bald siehst du hier, wie viele Stück noch im Automaten sind. Die Anbindung an unser Telemetrie-System ist in Arbeit.</span></div></div>`}
      ${groups.length > 1 ? `<div class="seg">${["Alle", ...groups].map((g) => `<button type="button" class="chip" data-g="${esc(g)}" aria-pressed="${g === active}">${esc(g)}</button>`).join("")}</div>` : ""}
      ${products.length ? shown.map((g) => `
        <div class="p-group">
          <h3>${esc(g)}</h3>
          ${products.filter((p) => p.group === g).map((p) => {
            const l = liveBySku.get(p.name);
            const price = l?.price ?? p.price;
            return `<div class="p-row">
              <div><div class="p-name">${esc(p.name)}</div>
                <div class="p-size">${esc(p.size || "")}${stockHtml(l)}</div></div>
              <div class="p-price">${euro.format(price)}</div>
            </div>`;
          }).join("")}
        </div>`).join("") : `<div class="empty"><strong>Noch kein Sortiment hinterlegt</strong></div>`}
      <p class="fine">Preise inkl. MwSt. ${live ? "" : "Aktuelle Preise am Automaten können abweichen."}</p>
    `;
  };

  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">Sortiment</h2><p>${esc(m.name)} · ${products.length} Produkte</p></div>
      <button type="button" class="round-btn" data-close aria-label="Schließen">${I.close}</button>
    </div>
    <div class="m-body" id="s-body">${body()}</div>
  `);
  const bind = () => card.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => {
    active = b.dataset.g; $("#s-body").innerHTML = body(); bind();
  }));
  bind();
}

function stockHtml(l) {
  if (!l) return "";
  const cls = l.stock <= 0 ? "out" : l.stock <= 2 ? "low" : "ok";
  const txt = l.stock <= 0 ? "Ausverkauft" : `${l.stock} verfügbar`;
  return `<span class="stock ${cls}"><i></i>${txt}</span>`;
}

// ============================================================ Konto
function renderAccountButton() {
  const u = auth.user();
  const b = $("#account-btn");
  b.className = "avatar-btn" + (u ? (u.role === "admin" ? " is-in is-admin" : " is-in") : "");
  b.innerHTML = u ? esc((u.name || u.email)[0].toUpperCase()) : I.user;
  b.setAttribute("aria-label", u ? `Konto von ${u.name}` : "Anmelden");
  $("#fab-add").hidden = !auth.isAdmin();
}

function openAccount(mode = "login") {
  const u = auth.user();
  if (u) {
    const card = openModal(`
      <div class="m-head"><h2 id="modal-title">Dein Konto</h2><button type="button" class="round-btn" data-close aria-label="Schließen">${I.close}</button></div>
      <div class="m-body form">
        <div class="acct-head">
          <div class="acct-av ${u.role === "admin" ? "admin" : ""}">${esc(u.name[0].toUpperCase())}</div>
          <div><strong style="font-size:17px">${esc(u.name)}</strong><div style="color:var(--muted);font-size:14px">${esc(u.email)}</div></div>
        </div>
        <div class="loc-status ${u.role === "admin" ? "ok" : ""}">
          <span>${u.role === "admin" ? "<strong>Admin</strong> · Du kannst Automaten anlegen, bearbeiten und Fotos hochladen." : "<strong>Nutzer</strong> · Du kannst Automaten ansehen und bewerten."}</span>
        </div>
        <button type="button" class="btn btn-soft btn-block" id="a-out">${I.logout}Abmelden</button>
        ${u.role === "admin" ? `<button type="button" class="link-btn" id="a-reset" style="justify-self:start;color:var(--muted);font-size:13px">Demo-Daten zurücksetzen</button>` : ""}
      </div>`, { narrow: true });
    $("#a-out", card).onclick = async () => { await auth.signOut(); closeModal(); toast("Abgemeldet"); };
    $("#a-reset", card)?.addEventListener("click", async () => {
      store.resetDemo(); state.machines = await store.listMachines(); refreshMarkers(); closeModal(); closeDetail(); toast("Demo zurückgesetzt");
    });
    return;
  }

  const isLogin = mode === "login";
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><img class="wordmark" src="assets/wordmark.png" alt="Boxry"></div>
      <button type="button" class="round-btn" data-close aria-label="Schließen">${I.close}</button>
    </div>
    <div class="m-body">
      <form class="form" id="a-form" novalidate>
        <div>
          <h2 id="modal-title" style="font-family:var(--font-display);font-size:24px;letter-spacing:-.02em;margin:0 0 4px">${isLogin ? "Willkommen zurück" : "Konto erstellen"}</h2>
          <p style="margin:0;color:var(--muted)">${isLogin ? "Melde dich an, um Automaten zu bewerten." : "Mit einem Konto kannst du jeden Automaten einmal bewerten."}</p>
        </div>
        <div class="segmented" role="group">
          <button type="button" data-mode="login" aria-pressed="${isLogin}">Anmelden</button>
          <button type="button" data-mode="signup" aria-pressed="${!isLogin}">Registrieren</button>
        </div>
        ${isLogin ? "" : `<div class="field"><label for="a-name">Name</label><input class="input" id="a-name" autocomplete="name" required></div>`}
        <div class="field"><label for="a-email">E-Mail</label><input class="input" id="a-email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="a-pw">Passwort</label><input class="input" id="a-pw" type="password" autocomplete="${isLogin ? "current-password" : "new-password"}" required></div>
        <p class="err" id="a-err" hidden></p>
        <button class="btn btn-dark btn-lg btn-block" type="submit">${isLogin ? "Anmelden" : "Konto erstellen"}</button>
        ${isLogin ? `
        <div class="divider">Demo zum Ausprobieren</div>
        <div class="demo-box">
          <div class="demo-btns">
            <button type="button" class="btn btn-green btn-sm" data-demo="admin@boxry.de">Als Admin</button>
            <button type="button" class="btn btn-ghost btn-sm" data-demo="nutzer@boxry.de">Als Nutzer</button>
          </div>
          <p>Admin: admin@boxry.de · Nutzer: nutzer@boxry.de · Passwort jeweils „boxry“. Im Demo-Modus wird alles nur in deinem Browser gespeichert.</p>
        </div>` : ""}
      </form>
    </div>`, { narrow: true });

  card.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => openAccount(b.dataset.mode)));
  card.querySelectorAll("[data-demo]").forEach((b) => b.addEventListener("click", () => doLogin(b.dataset.demo, "boxry")));
  $("#a-form", card).addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      if (isLogin) await doLogin($("#a-email").value, $("#a-pw").value, true);
      else { await auth.signUp($("#a-name").value, $("#a-email").value, $("#a-pw").value); closeModal(); toast("Konto erstellt"); }
    } catch (err) { const el = $("#a-err"); el.textContent = err.message; el.hidden = false; }
  });
  setTimeout(() => $(isLogin ? "#a-email" : "#a-name", card)?.focus({ preventScroll: true }), 60);
}

async function doLogin(email, pw, throwErr) {
  try {
    const u = await auth.signIn(email, pw);
    closeModal();
    toast(u.role === "admin" ? "Angemeldet als Admin" : `Hallo ${u.name}`);
  } catch (e) { if (throwErr) throw e; toast(e.message); }
}

// ============================================================ Editor (nur Admin)
let editor = null;

function openEditor(existing) {
  if (!auth.isAdmin()) { toast("Nur Admins können Automaten anlegen."); return; }
  const base = existing ? structuredClone(existing) : {
    name: "", category: "kombi", street: "", zip: "", city: "", lat: null, lng: null,
    locationHint: "", hours: "", description: "", vendonId: "", photos: [],
    products: [{ id: "n1", group: "Getränke", name: "", size: "", price: "" }],
  };
  editor = { data: base, isNew: !existing };
  renderEditor();
}

function renderEditor() {
  const d = editor.data;
  const located = d.lat != null && d.lng != null;
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${editor.isNew ? "Neuer Automat" : "Automat bearbeiten"}</h2><p>Nur für Admins sichtbar</p></div>
      <button type="button" class="round-btn" id="e-cancel" aria-label="Schließen">${I.close}</button>
    </div>
    <div class="m-body">
      <form class="form" id="e-form" novalidate>
        <div class="field"><label for="e-name">Name des Standorts</label>
          <input class="input" id="e-name" value="${esc(d.name)}" placeholder="z. B. Casa Padel" required></div>

        <div class="field"><span class="field-label">Art</span>
          <div class="segmented" role="group" id="e-cat">
            ${Object.entries(CATEGORIES).map(([k, l]) => `<button type="button" data-cat="${k}" aria-pressed="${d.category === k}">${k === "kombi" ? "Beides" : l}</button>`).join("")}
          </div></div>

        <div class="field"><label for="e-addr">Adresse suchen</label>
          <div class="addr-wrap">
            <input class="input" id="e-addr" placeholder="Straße, Hausnummer, Stadt" autocomplete="off">
            <div class="addr-results" id="e-addr-results" hidden></div>
          </div>
        </div>
        <div class="row-2">
          <div class="field"><label for="e-street">Straße und Nr.</label><input class="input" id="e-street" value="${esc(d.street)}"></div>
          <div class="row-3" style="grid-template-columns: 96px 1fr">
            <div class="field"><label for="e-zip">PLZ</label><input class="input" id="e-zip" inputmode="numeric" value="${esc(d.zip)}"></div>
            <div class="field"><label for="e-city">Stadt</label><input class="input" id="e-city" value="${esc(d.city)}"></div>
          </div>
        </div>
        <div class="loc-status ${located ? "ok" : ""}">
          <span>${located ? `Pin gesetzt (${d.lat.toFixed(5)}, ${d.lng.toFixed(5)})` : "Noch kein Pin auf der Karte"}</span>
          <button type="button" class="btn btn-soft btn-sm" id="e-pick" style="background:#fff">${I.pin}${located ? "Pin anpassen" : "Auf Karte setzen"}</button>
        </div>

        <div class="field"><label for="e-hint">Wo genau steht er?</label>
          <input class="input" id="e-hint" value="${esc(d.locationHint)}" placeholder="z. B. Eingangsbereich neben der Garderobe"></div>
        <div class="field"><label for="e-hours">Zugang / Öffnungszeiten</label>
          <input class="input" id="e-hours" value="${esc(d.hours)}" placeholder="z. B. Mo–So, 10:00–22:00"></div>
        <div class="field"><label for="e-desc">Kurzbeschreibung</label>
          <textarea class="textarea" id="e-desc" maxlength="280" placeholder="Was erwartet Besucher hier?">${esc(d.description)}</textarea></div>

        <div class="field"><span class="field-label">Fotos (max. ${MAX_PHOTOS_PER_MACHINE})</span>
          <div class="photo-grid" id="e-photos"></div>
          <input type="file" id="e-file" accept="image/*" multiple hidden>
          <small>Das erste Foto ist das Titelbild.</small></div>

        <div class="field"><span class="field-label">Sortiment & Preise</span>
          <div class="prod-edit" id="e-prods"></div>
          <button type="button" class="btn btn-soft btn-sm" id="e-addprod" style="justify-self:start">${I.plus}Produkt hinzufügen</button></div>

        <div class="field"><label for="e-vendon">Vendon-Geräte-ID</label>
          <input class="input" id="e-vendon" value="${esc(d.vendonId)}" placeholder="Folgt mit der Vendon-Anbindung">
          <small>Damit werden später Bestand und Preise live aus Vendon geladen.</small></div>
        <p class="err" id="e-err" hidden></p>
      </form>
    </div>
    <div class="m-foot">
      <button type="button" class="btn btn-ghost" id="e-cancel2">Abbrechen</button>
      <button type="button" class="btn btn-dark" id="e-save">${editor.isNew ? "Automat anlegen" : "Speichern"}</button>
    </div>
  `, { onClose: endEditor });

  const sync = () => {
    d.name = $("#e-name").value; d.street = $("#e-street").value; d.zip = $("#e-zip").value; d.city = $("#e-city").value;
    d.locationHint = $("#e-hint").value; d.hours = $("#e-hours").value; d.description = $("#e-desc").value; d.vendonId = $("#e-vendon").value;
    d.products = [...card.querySelectorAll(".prod-line")].map((row, i) => ({
      id: row.dataset.id || "p" + i,
      group: row.querySelector("[data-k=group]").value,
      name: row.querySelector("[data-k=name]").value,
      size: row.querySelector("[data-k=size]").value,
      price: row.querySelector("[data-k=price]").value,
    }));
  };
  editor.sync = sync;

  card.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
    d.category = b.dataset.cat;
    card.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  }));

  // Adresssuche
  const addr = $("#e-addr"), res = $("#e-addr-results");
  let t;
  addr.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(async () => {
      if (addr.value.trim().length < 3) { res.hidden = true; return; }
      try {
        const items = await geocode(addr.value, { near: state.map?.center() });
        res.innerHTML = items.length ? items.map((r, i) => `<button type="button" class="sr-item" data-i="${i}"><span class="sr-icon">${I.pin}</span><span class="sr-text"><div class="sr-title">${esc(r.title)}</div><div class="sr-sub">${esc(r.subtitle)}</div></span></button>`).join("") : `<div class="sr-empty">Keine Adresse gefunden</div>`;
        res.hidden = false;
        res.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => {
          const r = items[+b.dataset.i];
          sync();
          Object.assign(d, { street: r.street || r.title, zip: r.zip, city: r.city, lat: r.lat, lng: r.lng });
          if (!d.name) d.name = "";
          state.map?.setDraft({ lat: r.lat, lng: r.lng }, (p) => { d.lat = p.lat; d.lng = p.lng; });
          state.map?.flyTo({ lat: r.lat, lng: r.lng, zoom: 17 });
          renderEditor();
        }));
      } catch (e) { res.innerHTML = `<div class="sr-empty">Adresssuche gerade nicht erreichbar. Setze den Pin direkt auf der Karte.</div>`; res.hidden = false; }
    }, 280);
  });

  $("#e-pick").onclick = () => { sync(); startPick(); };

  // Fotos
  const renderPhotos = () => {
    const g = $("#e-photos");
    const slots = d.photos.map((src, i) => `
      <div class="photo-slot filled"><img src="${src}" alt="Foto ${i + 1}">
        <button type="button" class="ph-x" data-rm="${i}" aria-label="Foto entfernen">${I.close}</button>
        ${i === 0 ? `<span class="ph-cover">Titel</span>` : `<button type="button" class="ph-make" data-cover="${i}">Als Titel</button>`}
      </div>`);
    if (d.photos.length < MAX_PHOTOS_PER_MACHINE) slots.push(`<button type="button" class="photo-slot photo-add" id="e-addphoto" aria-label="Foto hinzufügen">${I.camera}</button>`);
    for (let i = slots.length; i < MAX_PHOTOS_PER_MACHINE; i++) slots.push(`<div class="photo-slot" aria-hidden="true"></div>`);
    g.innerHTML = slots.join("");
    $("#e-addphoto")?.addEventListener("click", () => $("#e-file").click());
    g.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { d.photos.splice(+b.dataset.rm, 1); renderPhotos(); }));
    g.querySelectorAll("[data-cover]").forEach((b) => b.addEventListener("click", () => { const [p] = d.photos.splice(+b.dataset.cover, 1); d.photos.unshift(p); renderPhotos(); }));
  };
  renderPhotos();
  $("#e-file").addEventListener("change", async (e) => {
    const files = [...e.target.files];
    const room = MAX_PHOTOS_PER_MACHINE - d.photos.length;
    if (files.length > room) toast(`Maximal ${MAX_PHOTOS_PER_MACHINE} Fotos. ${room} ${room === 1 ? "wurde" : "wurden"} übernommen.`);
    for (const f of files.slice(0, room)) {
      try { d.photos.push(await compressImage(f)); } catch (err) { toast("Ein Foto konnte nicht gelesen werden."); }
    }
    e.target.value = "";
    renderPhotos();
  });

  // Produkte
  const renderProds = () => {
    $("#e-prods").innerHTML = d.products.map((p, i) => `
      <div class="prod-line" data-id="${esc(p.id || "")}">
        <input class="input" data-k="name" value="${esc(p.name)}" placeholder="Produkt" aria-label="Produkt">
        <input class="input" data-k="size" value="${esc(p.size)}" placeholder="0,5 l" aria-label="Größe">
        <input class="input" data-k="price" value="${p.price === "" ? "" : esc(String(p.price).replace(".", ","))}" inputmode="decimal" placeholder="2,50" aria-label="Preis in Euro">
        <button type="button" class="round-btn" data-rmp="${i}" aria-label="Produkt entfernen">${I.trash}</button>
        <select class="select" data-k="group" aria-label="Kategorie" style="grid-column:1 / -1;min-height:38px;padding:6px 10px;font-size:14px;color:var(--ink-2)">
          ${PRODUCT_GROUPS.map((g) => `<option ${g === p.group ? "selected" : ""}>${g}</option>`).join("")}
        </select>
      </div>`).join("");
    $("#e-prods").querySelectorAll("[data-rmp]").forEach((b) => b.addEventListener("click", () => { sync(); d.products.splice(+b.dataset.rmp, 1); renderProds(); }));
  };
  renderProds();
  $("#e-addprod").onclick = () => {
    sync();
    const last = d.products[d.products.length - 1];
    d.products.push({ id: "n" + Date.now(), group: last?.group || "Getränke", name: "", size: "", price: "" });
    renderProds();
    $("#e-prods").lastElementChild.querySelector("input").focus();
  };

  const cancel = () => { closeModal(); };
  $("#e-cancel").onclick = cancel;
  $("#e-cancel2").onclick = cancel;
  $("#e-save").onclick = async () => {
    sync();
    const err = $("#e-err");
    const problems = [];
    if (!d.name.trim()) problems.push("einen Namen");
    if (!d.street.trim() || !d.city.trim()) problems.push("die Adresse");
    if (d.lat == null) problems.push("den Pin auf der Karte");
    if (problems.length) { err.textContent = "Bitte ergänze " + problems.join(", ") + "."; err.hidden = false; err.scrollIntoView({ block: "nearest" }); return; }
    const out = {
      ...d,
      name: d.name.trim(),
      products: d.products.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim(), price: parsePrice(p.price) })),
    };
    try {
      const saved = await store.saveMachine(auth.user(), out);
      state.machines = await store.listMachines();
      editor = null;
      closeModal();
      refreshMarkers();
      openDetail(saved.id, { fly: true });
      toast(out.id ? "Änderungen gespeichert" : "Automat angelegt");
    } catch (e) { err.textContent = e.message; err.hidden = false; }
  };
}

function endEditor() {
  if (document.body.classList.contains("picking")) return;
  editor = null;
  state.map?.setDraft(null);
}

function startPick() {
  const d = editor.data;
  hideModal();
  document.body.classList.add("picking");
  $("#pick-banner").hidden = false;
  const pos = d.lat != null ? { lat: d.lat, lng: d.lng } : state.map.center();
  d.lat = pos.lat; d.lng = pos.lng;
  state.map.setDraft(pos, (p) => { d.lat = p.lat; d.lng = p.lng; });
  state.map.flyTo({ ...pos, zoom: 17 });
}

function handleMapClick(p) {
  if (document.body.classList.contains("picking") && editor) {
    editor.data.lat = p.lat; editor.data.lng = p.lng;
    state.map.setDraft(p, (q) => { editor.data.lat = q.lat; editor.data.lng = q.lng; });
  }
}

function finishPick() {
  document.body.classList.remove("picking");
  $("#pick-banner").hidden = true;
  renderEditor();
}

function parsePrice(v) {
  const n = parseFloat(String(v).replace(/[^\d,.-]/g, "").replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function compressImage(file, max = 1280, q = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", q));
    };
    img.onerror = reject;
    img.src = url;
  });
}

// ============================================================ Suche
function bindSearch() {
  const input = $("#search-input"), box = $("#search-results"), clear = $("#search-clear");
  let t, seq = 0, active = -1, items = [];

  const close = () => { box.hidden = true; active = -1; };
  const choose = (it) => {
    close();
    input.blur();
    if (it.type === "machine") { input.value = ""; clear.hidden = true; openDetail(it.id, { fly: true }); return; }
    input.value = it.title;
    clear.hidden = false;
    if (state.selectedId) closeDetail();
    if (it.bounds && it.kind === "city") state.map?.fitBounds(it.bounds, mapPadding());
    else state.map?.flyTo({ lat: it.lat, lng: it.lng, zoom: it.kind === "city" ? 12 : 15 }, mapPadding());
    setSnap("peek");
  };

  const render = (q, places, loading) => {
    const ql = q.toLowerCase();
    const machines = state.machines.filter((m) => [m.name, m.street, m.city, m.zip].join(" ").toLowerCase().includes(ql)).slice(0, 5);
    items = [...machines.map((m) => ({ type: "machine", id: m.id, title: m.name, subtitle: `${m.street}, ${m.city}` })), ...places.map((p) => ({ type: "place", ...p }))];
    let html = "";
    if (machines.length) html += `<div class="sr-group">Boxry Automaten</div>` + machines.map((m, i) => srItem(items[i], i, I.machine, true)).join("");
    if (places.length) html += `<div class="sr-group">Orte</div>` + places.map((p, j) => srItem(items[machines.length + j], machines.length + j, p.kind === "city" ? I.city : I.pin)).join("");
    if (!html) html = `<div class="sr-empty">${loading ? "Suche …" : "Nichts gefunden. Probiere eine Stadt wie „München“."}</div>`;
    box.innerHTML = html;
    box.hidden = false;
    box.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("mousedown", (e) => { e.preventDefault(); choose(items[+b.dataset.i]); }));
  };

  input.addEventListener("input", () => {
    const q = input.value.trim();
    clear.hidden = !input.value;
    clearTimeout(t);
    if (q.length < 2) { close(); return; }
    render(q, [], true);
    const my = ++seq;
    t = setTimeout(async () => {
      let places = [];
      try { places = await geocode(q, { near: state.map?.center() }); } catch (e) {}
      if (my === seq) render(q, places, false);
    }, 250);
  });
  input.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    const els = [...box.querySelectorAll("[data-i]")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length;
      els.forEach((x, i) => x.classList.toggle("is-active", i === active));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const it = items[active >= 0 ? active : 0];
      if (it) choose(it);
    } else if (e.key === "Escape") close();
  });
  input.addEventListener("blur", () => setTimeout(close, 120));
  input.addEventListener("focus", () => { if (input.value.trim().length >= 2) input.dispatchEvent(new Event("input")); });
  clear.addEventListener("click", () => { input.value = ""; clear.hidden = true; close(); input.focus(); });
}

function srItem(it, i, icon, machine) {
  return `<button type="button" class="sr-item" data-i="${i}" role="option"><span class="sr-icon${machine ? " is-machine" : ""}">${icon}</span><span class="sr-text"><div class="sr-title">${esc(it.title)}</div><div class="sr-sub">${esc(it.subtitle)}</div></span></button>`;
}

// ============================================================ Rahmen
function bindChrome() {
  bindSearch();
  $("#account-btn").onclick = () => openAccount();
  $("#fab-add").onclick = () => openEditor(null);
  $("#pick-done").onclick = finishPick;
  $("#zoom-in").onclick = () => state.map?.zoomBy(1);
  $("#zoom-out").onclick = () => state.map?.zoomBy(-1);
  $("#locate").onclick = () => {
    if (!navigator.geolocation) return toast("Standort ist in diesem Browser nicht verfügbar.");
    navigator.geolocation.getCurrentPosition(
      (p) => state.map?.flyTo({ lat: p.coords.latitude, lng: p.coords.longitude, zoom: 13 }, mapPadding()),
      () => toast("Standortfreigabe wurde nicht erteilt."),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };
  $("#modal").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeModal(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#modal").hidden) closeModal();
  });
  bindSheet();
  addEventListener("resize", () => state.map?.resize());
}

// Bottom-Sheet am Handy
function setSnap(s) {
  if (!isMobile() || !s) return;
  $("#panel").dataset.snap = s;
}
function bindSheet() {
  const panel = $("#panel"), grab = $("#sheet-grab");
  let startY = 0, startT = 0, dragging = false, h = 0;
  const order = ["peek", "half", "full"];
  const ty = () => new DOMMatrix(getComputedStyle(panel).transform).m42;
  grab.addEventListener("pointerdown", (e) => {
    if (!isMobile()) return;
    dragging = true; startY = e.clientY; startT = ty(); h = panel.offsetHeight;
    panel.classList.add("dragging"); grab.setPointerCapture(e.pointerId);
  });
  grab.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const y = Math.max(0, Math.min(h - 120, startT + e.clientY - startY));
    panel.style.transform = `translateY(${y}px)`;
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    panel.classList.remove("dragging");
    const moved = e.clientY - startY;
    panel.style.transform = "";
    const cur = order.indexOf(panel.dataset.snap);
    if (Math.abs(moved) < 6) panel.dataset.snap = order[(cur + 1) % 3];
    else if (moved < -40) panel.dataset.snap = order[Math.min(2, cur + 1)];
    else if (moved > 40) panel.dataset.snap = order[Math.max(0, cur - 1)];
  };
  grab.addEventListener("pointerup", end);
  grab.addEventListener("pointercancel", end);
  // Tippen auf den Kopf der Liste öffnet das Sheet
  $("#panel-scroll").addEventListener("click", (e) => {
    if (isMobile() && panel.dataset.snap === "peek" && !e.target.closest("button, a")) panel.dataset.snap = "half";
  });
}

// Modal
let modalOnClose = null;
function openModal(html, { narrow, onClose } = {}) {
  const m = $("#modal"), card = $("#modal-card");
  if (!m.hidden && modalOnClose && modalOnClose !== onClose) { const f = modalOnClose; modalOnClose = null; f(); }
  card.className = "modal-card" + (narrow ? " is-narrow" : "");
  card.innerHTML = html;
  m.hidden = false;
  modalOnClose = onClose || null;
  return card;
}
function hideModal() { $("#modal").hidden = true; }
function closeModal() {
  $("#modal").hidden = true;
  $("#modal-card").innerHTML = "";
  const f = modalOnClose; modalOnClose = null;
  f?.();
}

// Hilfen
let toastT;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg; el.hidden = false;
  el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.hidden = true), 2400);
}

async function copyText(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch (e) { toast(text); }
}

function dist(a, b) {
  const dx = (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180), dy = a.lat - b.lat;
  return dx * dx + dy * dy;
}
