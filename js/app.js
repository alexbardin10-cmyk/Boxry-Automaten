import { createMap, escapeHtml as esc } from "./map.js";
import { store, MAX_PHOTOS_PER_MACHINE } from "./store.js";
import { auth } from "./auth.js";
import { geocode } from "./geocode.js";
import { vendon } from "./vendon.js";
import { machineHtml, productPicture } from "./machine-view.js";
import { t, tn, tx, getLang, setLang, LANGUAGES, locale } from "./i18n.js";
import { DAYS, TIMES, isStructured, defaultHours, dayName, summarize, isOpenNow } from "./hours.js";
import { notify } from "./notify.js";

const cfg = window.BOXRY_CONFIG;
const $ = (s, r = document) => r.querySelector(s);
const isMobile = () => matchMedia("(max-width: 760px)").matches;

const CATEGORY_KEYS = ["snacks", "getraenke", "kombi"];
const PRODUCT_GROUPS = ["drinks", "snacks", "protein", "other"];
// Ältere Einträge mit deutschen Gruppennamen weiter unterstützen
const GROUP_ALIASES = { "Getränke": "drinks", "Snacks": "snacks", "Protein & Fitness": "protein", "Sonstiges": "other" };
const groupKey = (g) => GROUP_ALIASES[g] || g || "other";
const catLabel = (c) => t("cat." + (c || "kombi"));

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
  mail: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>',
  locate: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5"/><circle cx="12" cy="12" r="7"/></svg>',
};


I.heart = '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/></svg>';
I.lock = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
I.globe = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5s1.1-5.9 3.6-8.5z"/></svg>';

const state = { machines: [], filter: "all", selectedId: null, map: null, tab: "locations" };

const euro = () => new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR" });
const num1 = () => new Intl.NumberFormat(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// ============================================================ Start
init();

async function init() {
  applyStaticText();
  try { await Promise.all([store.init(), auth.init()]); }
  catch (e) { console.error(e); toast(t("toast.dataErr")); }
  state.machines = await store.listMachines();
  try {
    state.map = await createMap($("#map"), {
      center: cfg.START_CENTER,
      zoom: cfg.START_ZOOM,
      onMapClick: handleMapClick,
      onMoveEnd: () => { if (!state.selectedId && state.tab === "locations") renderList(); },
    });
  } catch (e) {
    console.error(e);
    toast(t("toast.mapErr"));
  }
  refreshMarkers();
  bindChrome();
  renderAdminUi();
  auth.onChange(() => { renderAdminUi(); rerender(); });
  routeFromHash();
  // Live-Bestand im Hintergrund holen, danach stimmt die Anzahl der Produkte
  vendon.preload(state.machines).then(() => { if (state.tab === "locations" && $("#modal").hidden) rerender(); });
  // Rückkehr aus einer Bestätigungs- oder Passwort-Mail
  const ev = auth.takePendingEvent();
  if (ev === "recovery") openNewPassword();
  else if (ev === "confirmed") toast(t("acc.confirmed"));
  else if (ev === "linkError") toast(t("acc.linkError"));
  // Gemeinsamer Stand: beim Zurückkehren in die App und jede Minute neu laden
  const sync = async () => {
    if (store.mode !== "supabase" || document.hidden || !$("#modal").hidden || document.body.classList.contains("picking")) return;
    try { await store.refresh(); state.machines = await store.listMachines(); await vendon.preload(state.machines); refreshMarkers(); rerender(); } catch (e) { console.warn(e); }
  };
  document.addEventListener("visibilitychange", sync);
  setInterval(sync, 60000);
}

function routeFromHash() {
  const h = location.hash.slice(1);
  const m = h.match(/^automat-(.+)$/);
  if (h === "qr" || h === "wishes" || h === "feedback") return showTab(h);
  if (m && state.machines.some((x) => x.id === m[1])) { showTab("locations", true); return openDetail(m[1], { fly: true }); }
  showTab("locations", true);
  renderList();
}

function applyStaticText() {
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $("#search-input").placeholder = t("search.placeholder");
  $("#search-clear").setAttribute("aria-label", t("search.clear"));
  $("#account-btn").setAttribute("aria-label", t("menu"));
}

function refreshMarkers() {
  state.map?.setMachines(filtered(), (id) => { showTab("locations"); openDetail(id, { fly: true }); });
}

function filtered() {
  return state.machines.filter((m) => state.filter === "all" || m.category === state.filter || (m.category === "kombi" && state.filter !== "all"));
}

function rerender() {
  applyStaticText();
  if (state.tab === "qr") return renderQr();
  if (state.tab === "wishes") return renderWishes();
  if (state.tab === "feedback") return renderFeedback();
  if (state.selectedId) renderDetail(state.machines.find((m) => m.id === state.selectedId));
  else renderList();
}

const MENU_ICON = '<svg viewBox="0 0 24 24"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
function renderAdminUi() {
  const admin = auth.isAdmin();
  const u = auth.user();
  $("#fab-add").hidden = !admin;
  const btn = $("#account-btn");
  btn.classList.toggle("is-admin", admin);
  btn.classList.toggle("is-in", !!u);
  btn.innerHTML = u ? `<span class="avatar-initial">${esc((u.name || u.email || "?").trim().charAt(0).toUpperCase())}</span>` : MENU_ICON;
}

// ============================================================ Tabs
function showTab(tab, silent) {
  state.tab = tab;
  document.querySelectorAll(".tab").forEach((b) => { if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  $("#page-qr").hidden = tab !== "qr";
  $("#page-wishes").hidden = tab !== "wishes";
  $("#page-feedback").hidden = tab !== "feedback";
  document.body.classList.toggle("on-page", tab !== "locations");
  if (tab === "qr") { myPurchases.n = null; renderQr(); setHash("qr"); }
  else if (tab === "wishes") { renderWishes(); setHash("wishes"); }
  else if (tab === "feedback") { renderFeedback(); setHash("feedback"); }
  else if (!silent) { setHash(state.selectedId ? "automat-" + state.selectedId : ""); state.map?.resize(); if (!state.selectedId) renderList(); }
}

function setHash(h) {
  history.replaceState(null, "", h ? "#" + h : location.pathname + location.search);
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

  const chips = [["all", "filter.all"], ["snacks", "filter.snacks"], ["getraenke", "filter.drinks"]]
    .map(([k, l]) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${state.filter === k}">${t(l)}</button>`).join("");

  view.innerHTML = `
    <img class="brand-logo list-logo" src="assets/logo.png" alt="Boxry. Be sporty. Be smart. Be Boxry.">
    <div class="list-head">
      <div>
        <h1 class="list-title">${inView.length ? tn("list.near", inView.length) : t("list.title")}</h1>
        <p class="list-sub">${inView.length ? t("list.inView") : t("list.noneHere")}</p>
      </div>
    </div>
    <div class="chips" role="group">${chips}</div>
    ${inView.length ? `<div class="cards">${inView.map(cardHtml).join("")}</div>` : `
      <div class="empty">
        <strong>${t("list.emptyTitle")}</strong>
        <span>${tn("list.emptyText", all.length)}</span>
        <button type="button" class="btn btn-dark btn-sm" id="show-all">${t("list.showAll")}</button>
      </div>`}
  `;
  view.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => {
    state.filter = b.dataset.filter; refreshMarkers(); renderList();
  }));
  view.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => openDetail(b.dataset.open, { fly: true })));
  $("#show-all", view)?.addEventListener("click", fitAll);
}

function cardHtml(m) {
  const r = store.ratingSummary(m.id);
  return `
  <button type="button" class="card" data-open="${esc(m.id)}">
    <div class="card-thumb">${m.photos?.[0] ? `<img src="${m.photos[0]}" alt="">` : placeholderArt()}</div>
    <div class="card-body">
      <div class="card-title">${esc(m.name)}</div>
      <div class="card-addr">${esc(m.street)}, ${esc(m.city)}</div>
      <div class="card-meta">
        <span class="tag">${catLabel(m.category)}</span>
        ${r.count ? `<span class="rating-inline">${I.star}${num1().format(r.avg)}</span>` : `<span style="color:var(--muted)">${t("new")}</span>`}
        <span class="dot-sep"></span><span>${t("products.n", { n: productCount(m) })}</span>
      </div>
    </div>
  </button>`;
}

function placeholderArt() { return `<div class="placeholder-art">${I.machine}</div>`; }

function fitAll() {
  const all = filtered();
  if (!all.length || !state.map) return;
  if (all.length === 1) { state.map.flyTo({ lat: all[0].lat, lng: all[0].lng, zoom: 14 }, mapPadding()); return; }
  const lats = all.map((m) => m.lat), lngs = all.map((m) => m.lng);
  state.map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], mapPadding());
}

function mapPadding() {
  return isMobile()
    ? { top: 90, bottom: Math.round(innerHeight * 0.5), left: 40, right: 40 }
    : { top: 60, bottom: 110, left: 408 + 60, right: 80 };
}

// ============================================================ Detail
function openDetail(id, { fly } = {}) {
  const m = state.machines.find((x) => x.id === id);
  if (!m) return;
  state.selectedId = id;
  state.map?.select(id);
  setHash("automat-" + id);
  renderDetail(m);
  setSnap(isMobile() ? "half" : null);
  if (fly && state.map) state.map.flyTo({ lat: m.lat, lng: m.lng, zoom: 15.5 }, mapPadding());
}

function closeDetail() {
  state.selectedId = null;
  state.map?.select(null);
  setHash("");
  renderList();
  setSnap("peek");
}

function renderDetail(m) {
  if (!m) return closeDetail();
  const view = $("#view-detail");
  $("#view-list").hidden = true;
  view.hidden = false;
  const r = store.ratingSummary(m.id);
  const photos = m.photos || [];
  const addr = `${m.street}, ${m.zip} ${m.city}`.replace(/\s+,/, ",");
  const hint = tx(m.locationHint), desc = tx(m.description);
  const reviews = store.reviews(m.id);

  view.innerHTML = `
    <div class="detail-top">
      <button type="button" class="back-btn" id="d-back">${I.back}${t("d.back")}</button>
      <button type="button" class="round-btn" id="d-share" aria-label="${t("d.share")}">${I.share}</button>
    </div>

    <div class="gallery">
      ${photos.length ? `
        <div class="gallery-track" id="g-track">${photos.map((p, i) => `<img src="${p}" alt="${esc(m.name)} ${i + 1}" loading="lazy">`).join("")}</div>
        ${photos.length > 1 ? `<div class="gallery-count" id="g-count">1 / ${photos.length}</div>` : ""}
      ` : `${placeholderArt()}<span class="gallery-note">${auth.canManage(m) ? t("d.noPhotosAdmin") : t("d.photosSoon")}</span>`}
    </div>

    <h1 class="d-title">${esc(m.name)}</h1>
    <div class="d-sub">
      <span class="tag">${catLabel(m.category)}</span>
      ${r.count ? `<span class="rating-inline">${I.star}${num1().format(r.avg)}</span><span style="color:var(--muted)">(${r.count})</span>` : ""}
      <span class="dot-sep"></span><span>${esc(m.city)}</span>
    </div>

    <div class="d-actions">
      <button type="button" class="btn btn-dark btn-lg btn-block btn-sortiment" id="d-sortiment">
        ${I.basket}<span>${t("d.sortiment")}</span><span class="count">${productCount(m)}</span>${I.chevron}
      </button>
      <div class="d-actions-row">
        <a class="btn btn-soft" href="https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}" target="_blank" rel="noopener">${I.route}${t("d.route")}</a>
        <button type="button" class="btn btn-soft" id="d-copy">${I.pin}${t("d.copyAddr")}</button>
      </div>
    </div>

    <div class="d-section">
      <h2 class="d-h">${t("d.location")}</h2>
      <div class="info-row">${I.pin}<div class="info-main"><strong>${esc(m.street)}</strong><span>${esc(m.zip)} ${esc(m.city)}</span></div></div>
      ${hint ? `<div class="info-row">${I.door}<div class="info-main"><strong>${esc(hint)}</strong><span>${t("d.howToFind")}</span></div></div>` : ""}
      ${hoursHtml(m.hours)}
    </div>

    ${desc ? `<div class="d-section"><h2 class="d-h">${t("d.about")}</h2><p class="d-desc">${esc(desc)}</p></div>` : ""}

    <div class="d-section">
      <h2 class="d-h">${t("d.ratings")}</h2>
      <div class="rate-box">
        <div class="rate-summary">
          <span class="rate-big">${r.count ? num1().format(r.avg) : "–"}</span>
          <div>
            <div class="stars-static">${starsStatic(r.avg)}</div>
            <div class="rate-meta">${r.count ? tn("d.rating", r.count) : t("d.noRatings")}</div>
          </div>
        </div>
        <div class="field-label">${r.mine ? t("r.yours") : t("d.rateQ")}</div>
        <div class="stars-input" role="radiogroup" aria-label="${t("d.yourRating")}">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn${n <= r.mine ? " on" : ""}" data-star="${n}" role="radio" aria-checked="${n === r.mine}" aria-label="${t("d.stars", { n })}">${I.star}</button>`).join("")}
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="d-review" style="justify-self:start">${I.edit}${r.mine ? t("r.edit") : t("r.write")}</button>
        ${reviews.length ? `<div class="reviews">${reviews.map(reviewHtml).join("")}</div>` : ""}
      </div>
    </div>

    ${auth.canManage(m) ? `
    <div class="d-section">
      <h2 class="d-h">${t("d.admin")}</h2>
      <div class="admin-bar">
        <span class="badge-admin">ADMIN</span>
        <button type="button" class="btn btn-soft btn-sm" id="d-edit">${I.edit}${t("d.edit")}</button>
        <button type="button" class="btn btn-danger btn-sm" id="d-del">${I.trash}${t("d.delete")}</button>
      </div>
      <div id="d-confirm"></div>
    </div>` : ""}
  `;

  $("#d-back").onclick = closeDetail;
  $("#d-sortiment").onclick = () => openSortiment(m);
  $("#d-copy").onclick = () => copyText(addr, t("d.addrCopied"));
  $("#d-share").onclick = () => copyText(location.href.split("#")[0] + "#automat-" + m.id, t("d.linkCopied"));
  view.querySelectorAll("[data-star]").forEach((b) => b.addEventListener("click", () => openReview(m, +b.dataset.star)));
  $("#d-review").onclick = () => openReview(m, r.mine || 0);
  $("#d-unrate")?.addEventListener("click", async () => { await store.removeRating(m.id); renderDetail(m); toast(t("d.ratingRemoved")); });
  $("#d-edit")?.addEventListener("click", () => openEditor(m));
  $("#d-del")?.addEventListener("click", () => {
    $("#d-confirm").innerHTML = `<div class="confirm" style="margin-top:12px"><p>${t("d.deleteQ", { name: esc(m.name) })}</p>
      <div class="admin-bar"><button type="button" class="btn btn-danger btn-sm" id="d-del-yes" style="background:var(--danger);color:#fff">${t("d.deleteYes")}</button>
      <button type="button" class="btn btn-soft btn-sm" id="d-del-no">${t("d.cancel")}</button></div></div>`;
    $("#d-del-no").onclick = () => ($("#d-confirm").innerHTML = "");
    $("#d-del-yes").onclick = async () => {
      await store.deleteMachine(auth.user(), m.id);
      state.machines = await store.listMachines();
      refreshMarkers(); closeDetail(); toast(t("d.deleted"));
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
  let live = null;
  if (vendonLive(m)) {
    try { live = await vendon.fetchLive(vendon.idFor(m)); } catch (e) { console.warn(e); }
  }
  // Mit Vendon: nur die Produkte, die wirklich im Automaten sind
  const source = live ? live.products.map((p, i) => ({ id: "v" + i, group: p.group || "other", ...p })) : (m.products || []);
  const products = source.map((p) => ({ ...p, group: groupKey(p.group) }));
  const groups = PRODUCT_GROUPS.filter((g) => products.some((p) => p.group === g));
  const liveByName = new Map((live?.products || []).map((p) => [p.name, p]));
  const layout = live?.layout?.length ? live.layout : null;
  let mode = layout ? "machine" : "list";
  let query = "";
  let active = "all";
  const viewSwitch = () => layout ? `<div class="segmented view-switch">${[["machine", "s.viewMachine"], ["list", "s.viewList"]].map(([k, l]) => `<button type="button" data-view="${k}" aria-pressed="${k === mode}">${t(l)}</button>`).join("")}</div>` : "";
  const photoCredit = () => t("s.photoCredit").replace("Open Food Facts", '<a href="assets/products/QUELLEN.md" target="_blank" rel="noopener">Open Food Facts</a>');
  const liveNote = () => `<div class="vendon-note"><div class="vi">${I.live}</div><div><strong>${t("s.liveTitle")}</strong><span>${t("s.liveAt", { time: new Date(live.updatedAt).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) })}</span></div></div>`;
  const slotText = (slots) => t("s.slot", { s: slots.length > 1 ? `${slots[0]}–${slots[slots.length - 1]}` : slots[0] });
  const machineBody = () => `${liveNote()}${viewSwitch()}
    ${machineHtml(layout, { price: (p) => euro().format(p), slotLabel: (s) => t("s.slot", { s }), soldOut: t("s.soldOut") })}
    <p class="fine">${t("s.fineLive")} ${photoCredit()}</p>
    <div class="vm-info" id="vm-info" aria-live="polite"><span class="hint">${t("s.tapHint")}</span></div>`;

  const body = () => {
    if (mode === "machine") return machineBody();
    const shown = active === "all" ? groups : [active];
    return `
      ${live ? liveNote() + viewSwitch()
      : `<div class="vendon-note"><div class="vi">${I.live}</div><div><strong>${t("s.soonTitle")}</strong><span>${t("s.soonText")}</span></div></div>`}
      ${groups.length > 1 ? `<div class="seg">${["all", ...groups].map((g) => `<button type="button" class="chip" data-g="${g}" aria-pressed="${g === active}">${g === "all" ? t("s.all") : t("grp." + g)}</button>`).join("")}</div>` : ""}
      ${products.length > 8 ? `<input class="input p-search" id="s-q" type="search" placeholder="${esc(t("s.search"))}" value="${esc(query)}">` : ""}
      ${products.length ? shown.map((g) => {
        const items = products.filter((p) => p.group === g && (!query || p.name.toLowerCase().includes(query.toLowerCase())));
        if (!items.length) return "";
        return `
        <div class="p-group">
          <h3>${t("grp." + g)} <span>${items.length}</span></h3>
          <div class="p-grid">
          ${items.map((p) => {
            const l = liveByName.get(p.name);
            const price = l?.price ?? p.price;
            return `<div class="p-tile has-pic${l && l.stock != null && l.stock <= 0 ? " is-out" : ""}">
              <div class="p-pic">${productPicture(p.name)}</div>
              <div class="p-name">${esc(p.name)}</div>
              <div class="p-size">${esc(p.size || "")}</div>
              <div class="p-foot"><span class="p-price">${l?.priceVaries ? t("s.from", { p: euro().format(price) }) : euro().format(price)}</span>${stockHtml(l)}</div>
            </div>`;
          }).join("")}
          </div>
        </div>`;
      }).join("") : `<div class="empty"><strong>${t("s.empty")}</strong></div>`}
      <p class="fine">${live ? t("s.fineLive") : t("s.fine")} ${photoCredit()}</p>
    `;
  };

  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${t("s.title")}</h2><p>${t("s.count", { name: esc(m.name), n: products.length })}</p></div>
      ${auth.canManage(m) && !live ? `<button type="button" class="btn btn-soft btn-sm" id="s-edit">${I.edit}${t("s.editProducts")}</button>` : ""}
      <button type="button" class="round-btn" data-close aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body" id="s-body">${body()}</div>
  `);
  const bind = () => {
    card.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
      mode = b.dataset.view; $("#s-body").innerHTML = body(); $("#s-body").scrollTop = 0; bind();
    }));
    card.querySelectorAll(".vm-slot").forEach((b) => b.addEventListener("click", () => {
      const e = layout[+b.dataset.e];
      card.querySelectorAll(".vm-slot").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.e === b.dataset.e)));
      $("#vm-info").innerHTML = `<div class="vi-pic">${productPicture(e.name)}</div>
        <div><div class="p-name">${esc(e.name)}</div><div class="p-size">${esc([slotText(e.slots), e.size].filter(Boolean).join(" · "))}</div></div>
        <div class="vi-price">${euro().format(e.price)}${stockHtml(e)}</div>`;
    }));
    card.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => {
      active = b.dataset.g; $("#s-body").innerHTML = body(); bind();
    }));
    $("#s-q", card)?.addEventListener("input", (e) => {
      query = e.target.value; const pos = e.target.selectionStart;
      $("#s-body").innerHTML = body(); bind();
      const q = $("#s-q", card); q.focus(); q.setSelectionRange(pos, pos);
    });
  };
  bind();
  $("#s-edit", card)?.addEventListener("click", () => openEditor(m));
}

function stockHtml(l) {
  if (!l || l.stock == null) return "";
  const cls = l.stock <= 0 ? "out" : l.stock <= 2 ? "low" : "ok";
  const txt = l.stock <= 0 ? t("s.soldOut") : t("s.left", { n: l.stock });
  return `<span class="stock ${cls}"><i></i>${txt}</span>`;
}

// ============================================================ QR-Rabatt
function renderQr() {
  const o = store.offer();
  const code = o.code || "BOXRY";
  const url = location.href.split("#")[0] + "#qr";
  let qrSvg = "";
  try {
    const qr = window.qrcode(0, "M");
    qr.addData(code);
    qr.make();
    qrSvg = qr.createSvgTag({ cellSize: 6, margin: 0, scalable: true });
  } catch (e) { qrSvg = ""; }

  $("#page-qr").innerHTML = `
    <div class="page-inner">
      <div class="page-head"><img class="brand-logo" src="assets/logo.png" alt="Boxry. Be sporty. Be smart. Be Boxry.">${langButton()}</div>
      <div>
        <div class="eyebrow">${t("qr.eyebrow")}</div>
        <h1>${t("qr.title")}</h1>
      </div>
      <p class="lead">${t("qr.text")}</p>
      <div class="ticket">
        <div class="ticket-top">
          <div class="big">${esc(tx(o.title))}</div>
          <div class="small">${esc(tx(o.sub))}</div>
        </div>
        <div class="ticket-cut"></div>
        <div class="ticket-qr">
          <div class="qr-box" role="img" aria-label="QR code ${esc(code)}">${qrSvg}</div>
          <div class="code-pill"><code>${esc(code)}</code><button type="button" id="qr-copy">${t("qr.copy")}</button></div>
        </div>
      </div>
      ${loyaltyHtml()}
      ${auth.isAdmin() ? `
      <div class="sheet form">
        <div class="admin-bar"><span class="badge-admin">ADMIN</span><strong>${t("qr.edit")}</strong></div>
        <p class="fine" style="margin:0">${t("qr.example")}</p>
        <div class="field"><label for="qr-t">${t("qr.offerTitle")}</label><input class="input" id="qr-t" value="${esc(tx(o.title))}"></div>
        <div class="field"><label for="qr-s">${t("qr.offerSub")}</label><input class="input" id="qr-s" value="${esc(tx(o.sub))}"></div>
        <div class="field"><label for="qr-c">${t("qr.code")}</label><input class="input" id="qr-c" value="${esc(code)}" style="text-transform:uppercase"></div>
        <button type="button" class="btn btn-dark" id="qr-save">${t("qr.save")}</button>
      </div>` : ""}
    </div>`;
  $("#qr-copy").onclick = () => copyText(code, t("qr.copied"));
  bindLangButton($("#page-qr"));
  bindLoyalty();
  $("#qr-save")?.addEventListener("click", async () => {
    await store.saveOffer(auth.user(), {
      title: $("#qr-t").value.trim(), sub: $("#qr-s").value.trim(),
      code: $("#qr-c").value.trim().toUpperCase().replace(/\s+/g, "") || "BOXRY",
    });
    renderQr(); toast(t("qr.savedMsg"));
  });
  void url;
}

// ============================================================ Treue-Status
let myPurchases = { userId: null, n: null, loading: false };

function tierInfo(n, tiers) {
  const sorted = [...tiers].sort((a, b) => a.min - b.min);
  let current = null, next = null;
  for (const tr of sorted) { if (n >= tr.min) current = tr; else { next = tr; break; } }
  return { current, next, sorted };
}

function tierBenefit(tr) {
  return [tr.discount ? t("loy.discount", { n: tr.discount }) : "", tr.perk ? esc(tr.perk) : ""].filter(Boolean).join(" + ");
}

function loyaltyHtml() {
  const u = auth.user();
  const { tiers } = store.loyalty();
  if (!u) {
    if (!auth.supportsAccounts) return "";
    return `<div class="sheet loy-teaser">
      <div><h2 class="d-h" style="margin:0">${t("loy.teaserTitle")}</h2><p class="muted-note">${t("loy.teaserText")}</p></div>
      <button type="button" class="btn btn-green" id="loy-login">${t("loy.teaserBtn")}</button>
    </div>`;
  }
  if (myPurchases.userId !== u.id) { myPurchases = { userId: u.id, n: null, loading: false }; }
  if (myPurchases.n === null && !myPurchases.loading) {
    myPurchases.loading = true;
    store.myPurchases().then((n) => { myPurchases = { userId: u.id, n: n ?? 0, loading: false, ready: n !== null }; if (state.tab === "qr" && !$("#loy-card")?.dataset.done) renderQr(); });
  }
  const n = myPurchases.n ?? 0;
  const { current, next, sorted } = tierInfo(n, tiers);
  const from = current?.min ?? 0;
  const pct = next ? Math.max(4, Math.min(100, Math.round(((n - from) / (next.min - from)) * 100))) : 100;
  return `<div class="sheet loy-card" id="loy-card" ${myPurchases.n !== null ? 'data-done="1"' : ""}>
    <div class="loy-head">
      <div><span class="field-label">${t("loy.yourStatus")}</span>
        <div class="loy-tier ${current ? "tier-" + esc(current.id) : ""}">${current ? esc(current.name) : t("loy.none")}</div></div>
      <div class="loy-count"><strong>${myPurchases.n === null ? "…" : n}</strong><span>${t("loy.purchases")}</span></div>
    </div>
    ${current ? `<p class="loy-benefit">${t("loy.youGet", { b: tierBenefit(current) })}</p>` : ""}
    ${next ? `<div class="loy-bar"><span style="width:${pct}%"></span></div>
      <p class="muted-note">${t("loy.toNext", { n: next.min - n, name: esc(next.name), b: tierBenefit(next) })}</p>` : `<p class="muted-note">${t("loy.top")}</p>`}
    <div class="loy-list">${sorted.map((tr) => `
      <div class="loy-row${current?.id === tr.id ? " on" : ""}">
        <span class="loy-dot tier-${esc(tr.id)}"></span>
        <strong>${esc(tr.name)}</strong>
        <span class="loy-min">${t("loy.from", { n: tr.min })}</span>
        <span class="loy-b">${tierBenefit(tr)}</span>
      </div>`).join("")}</div>
    <p class="fine" style="margin:0">${t("loy.note")}</p>
    ${u.superAdmin ? `<button type="button" class="btn btn-soft btn-sm" id="loy-edit" style="justify-self:start">${I.edit}${t("loy.edit")}</button>` : ""}
  </div>`;
}

function bindLoyalty() {
  $("#loy-login")?.addEventListener("click", () => openLogin("signup"));
  $("#loy-edit")?.addEventListener("click", openLoyaltyEditor);
}

function openLoyaltyEditor() {
  const cfgL = store.loyalty();
  const row = (tr) => `<div class="loy-erow">
      <input class="input" data-k="name" value="${esc(tr.name)}" aria-label="${t("loy.eName")}" placeholder="${t("loy.eName")}">
      <input class="input" data-k="min" type="number" min="0" inputmode="numeric" value="${tr.min}" aria-label="${t("loy.eMin")}">
      <input class="input" data-k="discount" type="number" min="0" max="100" inputmode="numeric" value="${tr.discount}" aria-label="${t("loy.eDiscount")}">
      <input class="input" data-k="perk" value="${esc(tr.perk || "")}" aria-label="${t("loy.ePerk")}" placeholder="${t("loy.ePerk")}">
    </div>`;
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${t("loy.edit")}</h2><p>${t("loy.editText")}</p></div>
      <button type="button" class="round-btn" data-close aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body form">
      <div class="loy-erow loy-ehead"><span>${t("loy.eName")}</span><span>${t("loy.eMin")}</span><span>${t("loy.eDiscount")}</span><span>${t("loy.ePerk")}</span></div>
      <div id="loy-rows">${cfgL.tiers.map(row).join("")}</div>
      <p class="err" id="loy-err" hidden></p>
      <button type="button" class="btn btn-dark btn-lg btn-block" id="loy-save">${t("qr.save")}</button>
    </div>`, { narrow: true });
  $("#loy-save", card).addEventListener("click", async () => {
    const tiers = [...card.querySelectorAll("#loy-rows .loy-erow")].map((r, i) => {
      const v = (k) => r.querySelector(`[data-k="${k}"]`).value.trim();
      return { id: cfgL.tiers[i]?.id || "tier" + i, name: v("name"), min: Math.max(0, parseInt(v("min"), 10) || 0), discount: Math.max(0, Math.min(100, parseInt(v("discount"), 10) || 0)), perk: v("perk") };
    }).filter((x) => x.name);
    try { await store.saveLoyalty(auth.user(), { tiers }); closeModal(); renderQr(); toast(t("qr.savedMsg")); }
    catch (e) { const el = $("#loy-err", card); el.textContent = t("toast.saveErr"); el.hidden = false; }
  });
}

// ============================================================ Kundenübersicht (Super-Admin)
function fmtDate(d, withTime) {
  if (!d) return "–";
  return new Date(d).toLocaleString(locale(), withTime ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" });
}

async function openCustomers() {
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${t("cu.title")}</h2><p>${t("cu.text")}</p></div>
      <button type="button" class="round-btn" data-close aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body form">
      <div class="cu-stats" id="cu-stats">${["total", "confirmed", "active_30d", "new_7d"].map((k) => `<div class="cu-stat"><strong data-s="${k}">…</strong><span>${t("cu.s." + k)}</span></div>`).join("")}</div>
      <input class="input" id="cu-q" type="search" placeholder="${esc(t("cu.search"))}" autocomplete="off">
      <div class="cu-list" id="cu-list"><p class="muted-note">${t("cu.loading")}</p></div>
    </div>`);
  const tiers = store.loyalty().tiers;
  const list = $("#cu-list", card);
  let rows = [];
  const rowHtml = (c) => {
    const tr = tierInfo(Number(c.purchases), tiers).current;
    return `<div class="cu-row" data-id="${esc(c.id)}">
      <button type="button" class="cu-main" data-open="${esc(c.id)}">
        <span class="acc-avatar sm">${esc((c.name || c.email || "?").charAt(0).toUpperCase())}</span>
        <span class="cu-meta"><strong>${esc(c.name || t("cu.noName"))}</strong><span>${esc(c.email)}</span></span>
        <span class="cu-right"><strong>${c.purchases}</strong><span>${tr ? esc(tr.name) : t("cu.purchasesShort")}</span></span>
      </button>
      <div class="cu-detail" hidden>
        <div class="cu-facts">
          <span>${t("cu.registered")}: <strong>${fmtDate(c.created_at)}</strong></span>
          <span>${t("cu.lastLogin")}: <strong>${fmtDate(c.last_sign_in_at, true)}</strong></span>
          <span>${t("cu.confirmed")}: <strong>${c.confirmed ? t("cu.yes") : t("cu.no")}</strong></span>
        </div>
        <div class="cu-actions"><span class="field-label">${t("cu.purchases")}</span>
          <button type="button" class="btn btn-soft btn-sm" data-adj="-1">−1</button>
          <button type="button" class="btn btn-soft btn-sm" data-adj="1">+1</button>
          <button type="button" class="btn btn-soft btn-sm" data-adj="5">+5</button>
          <button type="button" class="btn btn-soft btn-sm" data-adj="10">+10</button>
        </div>
      </div>
    </div>`;
  };
  const render = () => {
    list.innerHTML = rows.length ? rows.map(rowHtml).join("") : `<p class="muted-note">${t("cu.empty")}</p>`;
    list.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => { const d = b.parentElement.querySelector(".cu-detail"); d.hidden = !d.hidden; }));
    list.querySelectorAll("[data-adj]").forEach((b) => b.addEventListener("click", async () => {
      const row = b.closest(".cu-row"); const id = row.dataset.id;
      b.disabled = true;
      try {
        const n = await store.adjustPurchases(id, Number(b.dataset.adj));
        const c = rows.find((x) => x.id === id); c.purchases = n;
        render();
        list.querySelector(`.cu-row[data-id="${CSS.escape(id)}"] .cu-detail`).hidden = false;
        loadStats();
      } catch (e) { toast(t("toast.saveErr")); b.disabled = false; }
    }));
  };
  const fail = () => { list.innerHTML = `<p class="err">${t("cu.err")}</p>`; };
  const load = async (q) => {
    try { rows = await store.customers(q); render(); } catch (e) { console.error(e); fail(); }
  };
  const loadStats = async () => {
    try {
      const st = await store.customerStats();
      card.querySelectorAll("[data-s]").forEach((el) => (el.textContent = st[el.dataset.s] ?? 0));
    } catch (e) { card.querySelectorAll("[data-s]").forEach((el) => (el.textContent = "–")); }
  };
  let timer;
  $("#cu-q", card).addEventListener("input", (e) => { clearTimeout(timer); timer = setTimeout(() => load(e.target.value.trim()), 250); });
  loadStats(); load("");
}

// ============================================================ Produktwünsche
function renderWishes() {
  const wishes = store.wishes();
  const names = Object.fromEntries(state.machines.map((m) => [m.id, m.name]));
  $("#page-wishes").innerHTML = `
    <div class="page-inner">
      <div class="page-head"><img class="brand-logo" src="assets/logo.png" alt="Boxry. Be sporty. Be smart. Be Boxry.">${langButton()}</div>
      <div><h1>${t("w.title")}</h1></div>
      <p class="lead">${t("w.text")}</p>
      <form class="sheet wish-form" id="w-form" novalidate>
        <div class="field"><label for="w-product">${t("w.product")}</label>
          <input class="input" id="w-product" maxlength="80" placeholder="${esc(t("w.productPh"))}" autocomplete="off"></div>
        <div class="field"><label for="w-where">${t("w.where")}</label>
          <select class="select" id="w-where">
            <option value="">${t("w.anywhere")}</option>
            ${state.machines.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}, ${esc(m.city)}</option>`).join("")}
          </select></div>
        <p class="err" id="w-err" hidden></p>
        <button type="submit" class="btn btn-green btn-lg">${I.heart}${t("w.submit")}</button>
      </form>
      <div class="sheet">
        <h2 class="d-h">${t("w.popular")}</h2>
        <div class="wish-list">
          ${wishes.length ? wishes.map((w) => `
            <div class="wish">
              <div style="min-width:0"><div class="wish-name">${esc(w.product)}</div>
                <div class="wish-meta">${w.machineId && names[w.machineId] ? esc(names[w.machineId]) + " · " : ""}${tn("w.votes", w.votes)}</div></div>
              <div class="wish-actions">
                <button type="button" class="vote" data-vote="${esc(w.id)}" aria-pressed="${w.mine}">${I.heart}${w.mine ? t("w.voted") : t("w.metoo")}</button>
                ${auth.isAdmin() ? `<button type="button" class="round-btn" data-delw="${esc(w.id)}" aria-label="${t("w.delete")}">${I.trash}</button>` : ""}
              </div>
            </div>`).join("") : `<div class="sr-empty" style="padding:4px 0">${t("w.empty")}</div>`}
        </div>
      </div>
    </div>`;
  bindLangButton($("#page-wishes"));
  $("#w-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = $("#w-product").value.trim();
    if (v.length < 2) { const el = $("#w-err"); el.textContent = t("w.tooShort"); el.hidden = false; return; }
    try { await store.addWish(v, $("#w-where").value); renderWishes(); toast(t("w.thanks")); }
    catch (err) { console.error(err); toast(t("toast.saveErr")); }
  });
  $("#page-wishes").querySelectorAll("[data-vote]").forEach((b) => b.addEventListener("click", async () => { b.disabled = true; try { await store.toggleVote(b.dataset.vote); } catch (e) { toast(t("toast.saveErr")); } renderWishes(); }));
  $("#page-wishes").querySelectorAll("[data-delw]").forEach((b) => b.addEventListener("click", async () => { await store.deleteWish(auth.user(), b.dataset.delw); renderWishes(); }));
}

function langButton() {
  return `<button type="button" class="avatar-btn" data-open-menu aria-label="${t("menu")}" style="width:44px;height:44px;box-shadow:none;background:var(--surface)">${I.globe}</button>`;
}
function bindLangButton(root) { root.querySelector("[data-open-menu]")?.addEventListener("click", () => openMenu()); }

// ============================================================ Menü + Konto
function roleLabel(u) {
  if (u.superAdmin) return t("acc.roleSuper");
  if (u.role === "admin") return t("acc.roleOperator", { name: esc(u.tenantName || "") });
  return t("acc.roleCustomer");
}

function openMenu() {
  const u = auth.user();
  const accounts = auth.supportsAccounts;
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><img class="brand-logo" src="assets/logo.png" alt="Boxry. Be sporty. Be smart. Be Boxry."></div>
      <button type="button" class="round-btn" data-close aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body form">
      ${u ? `
        <div class="acc-card">
          <span class="acc-avatar">${esc((u.name || u.email).charAt(0).toUpperCase())}</span>
          <div class="acc-meta"><strong>${esc(u.name || "")}</strong><span>${esc(u.email || "")}</span></div>
          <span class="acc-role${u.role === "admin" ? " is-admin" : ""}">${roleLabel(u)}</span>
        </div>
        ${u.role === "admin" ? `<p class="muted-note">${t("m.adminText")}</p>` : ""}
        ${u.superAdmin && store.mode === "supabase" ? `<button type="button" class="btn btn-dark btn-block" id="a-customers">${I.user}${t("cu.title")}</button>` : ""}
        <button type="button" class="btn btn-soft btn-block" id="a-out">${I.logout}${t("m.signOut")}</button>
        ${store.mode === "local" && u.role === "admin" ? `<button type="button" class="link-btn" id="a-reset" style="justify-self:start;color:var(--muted);font-size:13px">${t("m.reset")}</button>` : ""}
      ` : `
        <button type="button" class="btn btn-dark btn-lg btn-block" id="a-login">${I.user}${accounts ? t("acc.loginOrSignup") : t("m.teamLogin")}</button>
        ${accounts ? `<p class="muted-note">${t("acc.guestNote")}</p>` : ""}
      `}
      <div class="field"><span class="field-label">${t("m.language")}</span>
        <div class="lang-grid">${LANGUAGES.map((l) => `<button type="button" data-lang="${l.code}" aria-pressed="${l.code === getLang()}">${l.label}</button>`).join("")}</div>
      </div>
      <div>
        <a class="menu-link" href="https://boxry.de" target="_blank" rel="noopener">boxry.de ${I.chevron}</a>
      </div>
    </div>`, { narrow: true });
  card.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    setLang(b.dataset.lang); closeModal(); rerender();
  }));
  $("#a-login", card)?.addEventListener("click", () => openLogin("signin"));
  $("#a-customers", card)?.addEventListener("click", openCustomers);
  $("#a-out", card)?.addEventListener("click", async () => { await auth.signOut(); closeModal(); toast(t("m.signedOut")); });
  $("#a-reset", card)?.addEventListener("click", async () => {
    store.resetLocal(); state.machines = await store.listMachines(); refreshMarkers(); closeModal(); closeDetail(); rerender(); toast(t("m.resetDone"));
  });
}

const AUTH_ERRORS = { wrong: "l.wrong", unconfirmed: "acc.errUnconfirmed", exists: "acc.errExists", weak: "acc.errWeak", rate: "acc.errRate", unsupported: "acc.errUnsupported" };
function authErr(err) { return t(AUTH_ERRORS[err?.message] || "acc.errGeneric"); }

function openLogin(mode = "signin", prefill = "") {
  const accounts = auth.supportsAccounts;
  if (!accounts) mode = "signin";
  const titles = { signin: accounts ? t("acc.signinTitle") : t("l.title"), signup: t("acc.signupTitle"), reset: t("acc.resetTitle") };
  const texts = { signin: accounts ? t("acc.signinText") : t("l.text"), signup: t("acc.signupText"), reset: t("acc.resetText") };
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${titles[mode]}</h2><p>${texts[mode]}</p></div>
      <button type="button" class="round-btn" data-close aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body">
      ${accounts && mode !== "reset" ? `<div class="segmented" style="margin-bottom:16px">
        <button type="button" data-mode="signin" aria-pressed="${mode === "signin"}">${t("acc.tabSignin")}</button>
        <button type="button" data-mode="signup" aria-pressed="${mode === "signup"}">${t("acc.tabSignup")}</button>
      </div>` : ""}
      <form class="form" id="a-form" novalidate>
        ${mode === "signup" ? `<div class="field"><label for="a-name">${t("acc.name")}</label><input class="input" id="a-name" type="text" autocomplete="name" maxlength="60" required></div>` : ""}
        <div class="field"><label for="a-email">${t("l.email")}</label><input class="input" id="a-email" type="email" autocomplete="${mode === "signup" ? "email" : "username"}" value="${esc(prefill)}" required></div>
        ${mode !== "reset" ? `<div class="field"><label for="a-pw">${t("l.password")}</label><input class="input" id="a-pw" type="password" minlength="6" autocomplete="${mode === "signup" ? "new-password" : "current-password"}" required>
          ${mode === "signup" ? `<span class="field-hint">${t("acc.pwHint")}</span>` : ""}</div>` : ""}
        <p class="err" id="a-err" hidden></p>
        <button class="btn btn-dark btn-lg btn-block" type="submit">${mode === "signup" ? t("acc.signupBtn") : mode === "reset" ? t("acc.resetBtn") : t("l.submit")}</button>
        ${accounts && mode === "signin" ? `<button type="button" class="link-btn" id="a-forgot" style="justify-self:center">${t("acc.forgot")}</button>` : ""}
        ${mode === "reset" ? `<button type="button" class="link-btn" id="a-back" style="justify-self:center">${t("acc.backToSignin")}</button>` : ""}
      </form>
    </div>`, { narrow: true });
  const email = () => $("#a-email", card).value.trim();
  card.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => openLogin(b.dataset.mode, email())));
  $("#a-forgot", card)?.addEventListener("click", () => openLogin("reset", email()));
  $("#a-back", card)?.addEventListener("click", () => openLogin("signin", email()));
  const showErr = (msg) => { const el = $("#a-err", card); el.textContent = msg; el.hidden = false; };
  $("#a-form", card).addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter || card.querySelector('button[type="submit"]');
    const pw = $("#a-pw", card)?.value || "";
    if (!/^\S+@\S+\.\S+$/.test(email())) return showErr(t("acc.errEmail"));
    if (mode !== "reset" && pw.length < 6) return showErr(t("acc.errWeak"));
    if (mode === "signup" && !$("#a-name", card).value.trim()) return showErr(t("acc.errName"));
    btn.disabled = true;
    try {
      if (mode === "signin") {
        const u = await auth.signIn(email(), pw);
        closeModal(); toast(u.role === "admin" ? t("l.ok") : t("acc.welcome", { name: u.name }));
      } else if (mode === "signup") {
        const r = await auth.signUp($("#a-name", card).value, email(), pw);
        if (r.confirmed) { closeModal(); toast(t("acc.welcome", { name: auth.user()?.name || "" })); }
        else showMailSent(card, "acc.checkMailSignup", email());
      } else {
        await auth.resetPassword(email());
        showMailSent(card, "acc.checkMailReset", email());
      }
    } catch (err) { showErr(authErr(err)); btn.disabled = false; }
  });
  setTimeout(() => $(mode === "signup" ? "#a-name" : "#a-email", card)?.focus({ preventScroll: true }), 60);
}

function showMailSent(card, key, email) {
  $(".m-body", card).innerHTML = `
    <div class="done-box">
      <div class="done-check">${I.mail}</div>
      <h3>${t("acc.checkMailTitle")}</h3>
      <p>${t(key, { email: esc(email) })}</p>
      <p class="muted-note">${t("acc.checkMailSpam")}</p>
      <button type="button" class="btn btn-soft btn-block" data-close>${t("close")}</button>
    </div>`;
  $(".m-head .titles p", card)?.remove();
  card.querySelector(".m-body [data-close]").addEventListener("click", closeModal);
}

function openNewPassword() {
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${t("acc.newPwTitle")}</h2><p>${t("acc.newPwText")}</p></div>
      <button type="button" class="round-btn" data-close aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body">
      <form class="form" id="np-form" novalidate>
        <div class="field"><label for="np-pw">${t("acc.newPw")}</label><input class="input" id="np-pw" type="password" minlength="6" autocomplete="new-password" required><span class="field-hint">${t("acc.pwHint")}</span></div>
        <p class="err" id="np-err" hidden></p>
        <button class="btn btn-dark btn-lg btn-block" type="submit">${t("acc.newPwBtn")}</button>
      </form>
    </div>`, { narrow: true });
  $("#np-form", card).addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = $("#np-pw", card).value;
    const el = $("#np-err", card);
    if (pw.length < 6) { el.textContent = t("acc.errWeak"); el.hidden = false; return; }
    try { await auth.updatePassword(pw); closeModal(); toast(t("acc.newPwOk")); }
    catch (err) { el.textContent = authErr(err); el.hidden = false; }
  });
  setTimeout(() => $("#np-pw", card)?.focus({ preventScroll: true }), 60);
}

// ============================================================ Editor (nur Admin)
let editor = null;

function openEditor(existing) {
  if (!auth.isAdmin()) { toast(t("toast.adminOnly")); return; }
  const base = existing ? {
    ...structuredClone(existing),
    locationHint: tx(existing.locationHint), hours: isStructured(existing.hours) ? structuredClone(existing.hours) : defaultHours(), description: tx(existing.description),
    products: (existing.products || []).map((p) => ({ ...p, group: groupKey(p.group) })),
  } : {
    name: "", category: "kombi", street: "", zip: "", city: "", lat: null, lng: null,
    locationHint: "", hours: defaultHours(), description: "", vendonId: "", photos: [],
    products: [{ id: "n1", group: "drinks", name: "", size: "", price: "" }],
  };
  editor = { data: base, isNew: !existing };
  renderEditor();
}

function renderEditor() {
  const d = editor.data;
  const located = d.lat != null && d.lng != null;
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${editor.isNew ? t("e.newTitle") : t("e.editTitle")}</h2><p>${t("e.adminOnly")}</p></div>
      <button type="button" class="round-btn" id="e-cancel" aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body">
      <form class="form" id="e-form" novalidate>
        <div class="field"><label for="e-name">${t("e.name")}</label>
          <input class="input" id="e-name" value="${esc(d.name)}" placeholder="${esc(t("e.namePh"))}" required></div>

        <div class="field"><span class="field-label">${t("e.type")}</span>
          <div class="segmented" role="group" id="e-cat">
            ${CATEGORY_KEYS.map((k) => `<button type="button" data-cat="${k}" aria-pressed="${d.category === k}">${k === "kombi" ? t("cat.both") : catLabel(k)}</button>`).join("")}
          </div></div>

        <div class="field"><label for="e-addr">${t("e.addrSearch")}</label>
          <div class="addr-wrap">
            <div class="addr-row">
              <input class="input" id="e-addr" type="search" enterkeyhint="search" placeholder="${esc(t("e.addrPh"))}" autocomplete="off">
              <button type="button" class="btn btn-dark" id="e-addr-go">${t("e.addrGo")}</button>
            </div>
            <div class="addr-results" id="e-addr-results" hidden></div>
          </div>
        </div>
        <div class="row-2">
          <div class="field"><label for="e-street">${t("e.street")}</label><input class="input" id="e-street" value="${esc(d.street)}"></div>
          <div class="row-3" style="grid-template-columns: 96px 1fr">
            <div class="field"><label for="e-zip">${t("e.zip")}</label><input class="input" id="e-zip" inputmode="numeric" value="${esc(d.zip)}"></div>
            <div class="field"><label for="e-city">${t("e.city")}</label><input class="input" id="e-city" value="${esc(d.city)}"></div>
          </div>
        </div>
        <div class="loc-status ${located ? "ok" : ""}">
          <span>${located ? t("e.pinSet", { lat: d.lat.toFixed(5), lng: d.lng.toFixed(5) }) : t("e.noPin")}</span>
          <button type="button" class="btn btn-soft btn-sm" id="e-pick" style="background:#fff">${I.pin}${located ? t("e.pinAdjust") : t("e.pinSetBtn")}</button>
        </div>

        <div class="field"><label for="e-hint">${t("e.where")}</label>
          <input class="input" id="e-hint" value="${esc(d.locationHint)}" placeholder="${esc(t("e.wherePh"))}"></div>
        <div class="field"><span class="field-label">${t("h.title")}</span>
          <div class="hours-edit" id="e-hours"></div>
          <button type="button" class="btn btn-soft btn-sm" id="e-hours-copy" style="justify-self:start">${t("h.copyAll")}</button></div>
        <div class="field"><label for="e-desc">${t("e.desc")}</label>
          <textarea class="textarea" id="e-desc" maxlength="280" placeholder="${esc(t("e.descPh"))}">${esc(d.description)}</textarea></div>

        <div class="field"><span class="field-label">${t("e.photos", { n: MAX_PHOTOS_PER_MACHINE })}</span>
          <div class="photo-grid" id="e-photos"></div>
          <input type="file" id="e-file" accept="image/*" multiple hidden>
          <small>${t("e.coverHint")}</small></div>

        <div class="field"><span class="field-label">${t("e.products")}</span>
          ${vendonLive(d) ? `<div class="vendon-note"><div class="vi">${I.live}</div><div><span>${t("e.vendonActive")}</span></div></div>` : `
          <div class="prod-edit" id="e-prods"></div>
          <button type="button" class="btn btn-soft btn-sm" id="e-addprod" style="justify-self:start">${I.plus}${t("e.addProduct")}</button>`}</div>

        <div class="field"><label for="e-vendon">${t("e.vendon")}</label>
          <input class="input" id="e-vendon" value="${esc(d.vendonId)}" placeholder="${esc(t("e.vendonPh"))}">
          <small>${vendon.isConnected() ? t("e.vendonHint") : t("e.vendonPending")}</small></div>
        <p class="err" id="e-err" hidden></p>
      </form>
    </div>
    <div class="m-foot">
      <button type="button" class="btn btn-ghost" id="e-cancel2">${t("d.cancel")}</button>
      <button type="button" class="btn btn-dark" id="e-save">${editor.isNew ? t("e.create") : t("e.save")}</button>
    </div>
  `, { onClose: endEditor });

  const sync = () => {
    d.name = $("#e-name").value; d.street = $("#e-street").value; d.zip = $("#e-zip").value; d.city = $("#e-city").value;
    d.locationHint = $("#e-hint").value; d.description = $("#e-desc").value; d.vendonId = $("#e-vendon").value;
    d.hours = readHours(card);
    if (card.querySelector("#e-prods")) d.products = [...card.querySelectorAll(".prod-line")].map((row, i) => ({
      id: row.dataset.id || "p" + i,
      group: row.querySelector("[data-k=group]").value,
      name: row.querySelector("[data-k=name]").value,
      size: row.querySelector("[data-k=size]").value,
      price: row.querySelector("[data-k=price]").value,
    }));
  };

  card.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
    d.category = b.dataset.cat;
    card.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  }));

  const addr = $("#e-addr"), res = $("#e-addr-results");
  let tm, seq = 0, items = [];
  const pick = (r) => {
    sync();
    Object.assign(d, { street: r.street || r.title, zip: r.zip || d.zip, city: r.city || d.city, lat: r.lat, lng: r.lng });
    res.hidden = true;
    state.map?.setDraft({ lat: r.lat, lng: r.lng }, (p) => { d.lat = p.lat; d.lng = p.lng; });
    state.map?.flyTo({ lat: r.lat, lng: r.lng, zoom: 17 });
    renderEditor();
    toast(t("e.addrPicked"));
  };
  const search = async (thorough) => {
    const q = addr.value.trim();
    if (q.length < 3) { res.hidden = true; return; }
    const my = ++seq;
    res.innerHTML = `<div class="sr-empty">${t("search.loading")}</div>`; res.hidden = false;
    try {
      items = await geocode(q, { near: state.map?.center(), thorough });
      if (my !== seq) return;
      res.innerHTML = items.length
        ? items.map((r, i) => `<button type="button" class="sr-item" data-i="${i}"><span class="sr-icon">${I.pin}</span><span class="sr-text"><div class="sr-title">${esc(r.title)}</div><div class="sr-sub">${esc(r.subtitle)}</div></span></button>`).join("")
        : `<div class="sr-empty">${t("e.noAddr")}</div>`;
      res.querySelectorAll("[data-i]").forEach((b) => {
        // pointerdown: greift, bevor die Tastatur am Handy zuklappt und das Layout springt
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); pick(items[+b.dataset.i]); });
        b.addEventListener("keydown", (e) => { if (e.key === "Enter") pick(items[+b.dataset.i]); });
      });
    } catch (e) {
      if (my !== seq) return;
      res.innerHTML = `<div class="sr-empty">${t("e.addrOffline")}</div>`;
    }
  };
  addr.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => search(false), 350); });
  addr.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault(); clearTimeout(tm);
    if (!res.hidden && items.length && res.querySelector("[data-i]")) pick(items[0]); else search(true);
  });
  $("#e-addr-go").onclick = () => { clearTimeout(tm); search(true); };

  $("#e-pick").onclick = () => { sync(); startPick(); };

  const renderPhotos = () => {
    const g = $("#e-photos");
    const slots = d.photos.map((src, i) => `
      <div class="photo-slot filled"><img src="${src}" alt="">
        <button type="button" class="ph-x" data-rm="${i}" aria-label="${t("e.removePhoto")}">${I.close}</button>
        ${i === 0 ? `<span class="ph-cover">${t("e.cover")}</span>` : `<button type="button" class="ph-make" data-cover="${i}">${t("e.makeCover")}</button>`}
      </div>`);
    if (d.photos.length < MAX_PHOTOS_PER_MACHINE) slots.push(`<button type="button" class="photo-slot photo-add" id="e-addphoto" aria-label="${t("e.addPhoto")}">${I.camera}</button>`);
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
    if (files.length > room) toast(t("e.maxPhotos", { n: MAX_PHOTOS_PER_MACHINE, m: room }));
    for (const f of files.slice(0, room)) {
      try { d.photos.push(await compressImage(f)); } catch (err) { toast(t("e.photoErr")); }
    }
    e.target.value = "";
    renderPhotos();
  });

  const renderProds = () => {
    if (!$("#e-prods")) return;
    $("#e-prods").innerHTML = d.products.map((p, i) => `
      <div class="prod-line" data-id="${esc(p.id || "")}">
        <input class="input" data-k="name" value="${esc(p.name)}" placeholder="${t("e.product")}" aria-label="${t("e.product")}">
        <input class="input" data-k="size" value="${esc(p.size)}" placeholder="0,5 l" aria-label="${t("e.size")}">
        <input class="input" data-k="price" value="${p.price === "" ? "" : esc(String(p.price))}" inputmode="decimal" placeholder="2.50" aria-label="${t("e.price")}">
        <button type="button" class="round-btn" data-rmp="${i}" aria-label="${t("e.removeProduct")}">${I.trash}</button>
        <select class="select" data-k="group" aria-label="${t("e.group")}" style="grid-column:1 / -1;min-height:38px;padding:6px 10px;font-size:14px;color:var(--ink-2)">
          ${PRODUCT_GROUPS.map((g) => `<option value="${g}" ${g === p.group ? "selected" : ""}>${t("grp." + g)}</option>`).join("")}
        </select>
      </div>`).join("");
    $("#e-prods").querySelectorAll("[data-rmp]").forEach((b) => b.addEventListener("click", () => { sync(); d.products.splice(+b.dataset.rmp, 1); renderProds(); }));
  };
  renderProds();
  renderHoursEdit(card, d);
  $("#e-hours-copy").onclick = () => {
    d.hours = readHours(card);
    DAYS.forEach((k) => (d.hours[k] = d.hours.mon ? { ...d.hours.mon } : null));
    renderHoursEdit(card, d);
  };
  if ($("#e-addprod")) $("#e-addprod").onclick = () => {
    sync();
    const last = d.products[d.products.length - 1];
    d.products.push({ id: "n" + Date.now(), group: last?.group || "drinks", name: "", size: "", price: "" });
    renderProds();
    $("#e-prods").lastElementChild.querySelector("input").focus();
  };

  $("#e-cancel").onclick = () => closeModal();
  $("#e-cancel2").onclick = () => closeModal();
  $("#e-save").onclick = async () => {
    sync();
    const err = $("#e-err");
    const problems = [];
    if (!d.name.trim()) problems.push(t("e.missName"));
    if (!d.street.trim() || !d.city.trim()) problems.push(t("e.missAddr"));
    if (d.lat == null) problems.push(t("e.missPin"));
    if (problems.length) { err.textContent = t("e.missing", { list: problems.join(", ") }); err.hidden = false; err.scrollIntoView({ block: "nearest" }); return; }
    const out = {
      ...d,
      name: d.name.trim(),
      products: d.products.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim(), price: parsePrice(p.price) })),
    };
    $("#e-save").disabled = true;
    try {
      const saved = await store.saveMachine(auth.user(), out);
      state.machines = await store.listMachines();
      editor = null;
      closeModal();
      refreshMarkers();
      showTab("locations", true);
      openDetail(saved.id, { fly: true });
      toast(out.id ? t("e.saved") : t("e.created"));
    } catch (e) { console.error(e); err.textContent = e.message === "storage-full" ? t("e.storageFull") : e.message === "admin-only" ? t("toast.adminOnly") : t("toast.saveErr"); err.hidden = false; $("#e-save").disabled = false; }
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
  if (!document.body.classList.contains("picking")) { if (isMobile()) setSnap("min"); return; }
  if (editor) {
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


// ============================================================ Öffnungszeiten
function hoursHtml(h) {
  const rows = summarize(h);
  if (!rows.length) return "";
  const open = isOpenNow(h);
  return `<div class="info-row">${I.clock}<div class="info-main">
    ${open === null ? "" : `<span class="open-chip ${open ? "is-open" : ""}">${open ? t("h.openNow") : t("h.closedNow")}</span>`}
    <div class="hours-list">${rows.map((r) => `<div>${r.label ? `<span>${esc(r.label)}</span>` : ""}<strong>${esc(r.value)}</strong></div>`).join("")}</div>
  </div></div>`;
}

function renderHoursEdit(card, d) {
  const h = d.hours;
  const opts = (sel, list) => list.map((x) => `<option ${x === sel ? "selected" : ""}>${x}</option>`).join("");
  $("#e-hours", card).innerHTML = DAYS.map((day) => {
    const v = h[day];
    return `<div class="h-row" data-day="${day}">
      <label class="switch"><input type="checkbox" data-k="on" ${v ? "checked" : ""}><span></span></label>
      <span class="h-day">${esc(dayName(day, "long"))}</span>
      ${v ? `<span class="h-times">
        <select class="select" data-k="o" aria-label="${t("h.from")}">${opts(v.o, TIMES.slice(0, 48))}</select>
        <span class="h-dash">–</span>
        <select class="select" data-k="c" aria-label="${t("h.to")}">${opts(v.c, TIMES.slice(1))}</select>
      </span>` : `<span class="h-closed">${t("h.closed")}</span>`}
    </div>`;
  }).join("");
  card.querySelectorAll('.h-row [data-k="on"]').forEach((cb) => cb.addEventListener("change", () => {
    d.hours = readHours(card);
    const day = cb.closest(".h-row").dataset.day;
    d.hours[day] = cb.checked ? { o: "10:00", c: "22:00" } : null;
    renderHoursEdit(card, d);
  }));
}

function readHours(card) {
  const out = {};
  card.querySelectorAll(".h-row").forEach((row) => {
    const on = row.querySelector('[data-k="on"]').checked;
    const o = row.querySelector('[data-k="o"]'), c = row.querySelector('[data-k="c"]');
    out[row.dataset.day] = on ? { o: o ? o.value : "10:00", c: c ? c.value : "22:00" } : null;
  });
  return out;
}

function vendonLive(m) { return vendon.isConnected() && Boolean(vendon.idFor(m)); }
/** Anzahl Produkte: live aus Vendon, sonst aus der gepflegten Liste */
function productCount(m) { return (vendon.cached(vendon.idFor(m))?.products || m.products || []).length; }

// ============================================================ Bewertungen
function reviewHtml(r) {
  const date = new Date(r.editedAt || r.at).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
  return `<div class="review">
    <div class="review-head"><span class="stars-static">${starsStatic(r.stars)}</span>
      <span class="review-meta">${r.mine ? t("r.yours") : t("r.anon")} · ${date}${r.editedAt ? " · " + t("r.edited") : ""}</span></div>
    ${r.text ? `<p>${esc(r.text)}</p>` : ""}
  </div>`;
}

function openReview(m, preset) {
  const r = store.ratingSummary(m.id);
  let stars = preset || r.mine || 0;
  const card = openModal(`
    <div class="m-head">
      <div class="titles"><h2 id="modal-title">${r.mine ? t("r.edit") : t("r.write")}</h2><p>${esc(m.name)}</p></div>
      <button type="button" class="round-btn" data-close aria-label="${t("close")}">${I.close}</button>
    </div>
    <div class="m-body form">
      <div class="stars-input stars-lg" role="radiogroup" aria-label="${t("d.yourRating")}" id="rv-stars"></div>
      <textarea class="textarea" id="rv-text" maxlength="1000" placeholder="${esc(t("r.textPh"))}">${esc(r.mineText)}</textarea>
      <p class="rate-hint" style="margin:0">${t("r.hint")}</p>
      <p class="err" id="rv-err" hidden></p>
      <button type="button" class="btn btn-dark btn-lg btn-block" id="rv-save">${r.mine ? t("r.update") : t("r.submit")}</button>
      ${r.mine ? `<button type="button" class="link-btn" id="rv-del" style="justify-self:center;color:var(--muted)">${t("d.remove")}</button>` : ""}
    </div>`, { narrow: true });
  const paint = () => {
    $("#rv-stars", card).innerHTML = [1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn${n <= stars ? " on" : ""}" data-s="${n}" role="radio" aria-checked="${n === stars}" aria-label="${t("d.stars", { n })}">${I.star}</button>`).join("");
    card.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => { stars = +b.dataset.s; paint(); }));
  };
  paint();
  $("#rv-save", card).onclick = async () => {
    if (!stars) { const e = $("#rv-err", card); e.textContent = t("r.chooseStars"); e.hidden = false; return; }
    const text = $("#rv-text", card).value;
    const btn = $("#rv-save", card); btn.disabled = true;
    let isUpdate;
    try { ({ isUpdate } = await store.setRating(m.id, stars, text)); }
    catch (e) { console.error(e); btn.disabled = false; const er = $("#rv-err", card); er.textContent = t("toast.saveErr"); er.hidden = false; return; }
    const sum = store.ratingSummary(m.id);
    closeModal();
    renderDetail(m);
    toast(isUpdate ? t("d.ratingChanged") : t("d.ratingThanks"));
    notify(`${isUpdate ? "Bewertung geändert" : "Neue Bewertung"}: ${m.name} – ${stars}/5`, {
      Automat: `${m.name}, ${m.street}, ${m.zip} ${m.city}`,
      Sterne: `${stars} von 5`,
      Text: text.trim() || "(kein Text)",
      "Aktueller Score": `${sum.avg.toFixed(1).replace(".", ",")} aus ${sum.count} Bewertung(en)`,
    });
  };
  $("#rv-del", card)?.addEventListener("click", async () => { await store.removeRating(m.id); closeModal(); renderDetail(m); toast(t("d.ratingRemoved")); });
}

// ============================================================ Feedback
const FEEDBACK_TOPICS = ["dispense", "payment", "empty", "damage", "idea", "other"];
let feedbackSent = false;

function renderFeedback() {
  const page = $("#page-feedback");
  if (feedbackSent) {
    page.innerHTML = `<div class="page-inner">
      <div class="page-head"><img class="brand-logo" src="assets/logo.png" alt="Boxry. Be sporty. Be smart. Be Boxry.">${langButton()}</div>
      <div class="sheet done-box">
        <div class="done-check"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
        <h1>${t("f.thanksTitle")}</h1>
        <p class="lead">${t("f.thanksText")}</p>
        <button type="button" class="btn btn-soft" id="f-again">${t("f.again")}</button>
      </div></div>`;
    bindLangButton(page);
    $("#f-again").onclick = () => { feedbackSent = false; renderFeedback(); };
    return;
  }
  page.innerHTML = `
    <div class="page-inner">
      <div class="page-head"><img class="brand-logo" src="assets/logo.png" alt="Boxry. Be sporty. Be smart. Be Boxry.">${langButton()}</div>
      <div><h1>${t("f.title")}</h1></div>
      <p class="lead">${t("f.text")}</p>
      <form class="sheet form" id="f-form" novalidate>
        <div class="field"><label for="f-where">${t("f.where")}</label>
          <select class="select" id="f-where">
            <option value="">${t("f.pick")}</option>
            ${state.machines.map((m) => `<option value="${esc(m.id)}" ${m.id === state.selectedId ? "selected" : ""}>${esc(m.name)}, ${esc(m.city)}</option>`).join("")}
          </select></div>
        <div class="field"><label for="f-topic">${t("f.topic")}</label>
          <select class="select" id="f-topic">
            <option value="">${t("f.pickTopic")}</option>
            ${FEEDBACK_TOPICS.map((k) => `<option value="${k}">${t("f.t." + k)}</option>`).join("")}
          </select></div>
        <div class="field"><label for="f-msg">${t("f.msg")}</label>
          <textarea class="textarea" id="f-msg" maxlength="2000" placeholder="${esc(t("f.msgPh"))}"></textarea></div>
        <div class="field"><label for="f-email">${t("f.email")}</label>
          <input class="input" id="f-email" type="email" autocomplete="email" placeholder="name@mail.com" value="${esc(auth.user()?.email || "")}">
          <small>${t("f.emailHint")}</small></div>
        <p class="err" id="f-err" hidden></p>
        <button type="submit" class="btn btn-dark btn-lg" id="f-send">${t("f.submit")}</button>
      </form>
      <p class="fine" style="margin:0">${t("f.note")}</p>
    </div>`;
  bindLangButton(page);

  $("#f-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#f-err"), msg = $("#f-msg").value.trim(), topic = $("#f-topic").value;
    if (!topic) { err.textContent = t("f.errTopic"); err.hidden = false; return; }
    if (msg.length < 3) { err.textContent = t("f.errMsg"); err.hidden = false; return; }
    const btn = $("#f-send"); btn.disabled = true; btn.textContent = t("f.sending");
    const m = state.machines.find((x) => x.id === $("#f-where").value);
    const ok = await notify(`Feedback: ${t("f.t." + topic)}${m ? " – " + m.name : ""}`, {
      Automat: m ? `${m.name}, ${m.street}, ${m.zip} ${m.city}` : "(nicht angegeben)",
      Thema: t("f.t." + topic),
      Nachricht: msg,
      "E-Mail für Antwort": $("#f-email").value.trim() || "(keine)",
      Sprache: getLang(),
      ...( $("#f-email").value.trim() ? { _replyto: $("#f-email").value.trim() } : {}),
    });
    if (ok) { feedbackSent = true; renderFeedback(); }
    else {
      btn.disabled = false; btn.textContent = t("f.submit");
      err.innerHTML = `${t("f.errSend")} <strong style="user-select:all">${esc(cfg.NOTIFY_EMAIL || "info@boxry.de")}</strong>`; err.hidden = false;
    }
  });
}

// ============================================================ Suche
function bindSearch() {
  const input = $("#search-input"), box = $("#search-results"), clear = $("#search-clear");
  let tm, seq = 0, active = -1, items = [];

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
    if (machines.length) html += `<div class="sr-group">${t("search.machines")}</div>` + machines.map((m, i) => srItem(items[i], i, I.machine, true)).join("");
    if (places.length) html += `<div class="sr-group">${t("search.places")}</div>` + places.map((p, j) => srItem(items[machines.length + j], machines.length + j, p.kind === "city" ? I.city : I.pin)).join("");
    if (!html) html = `<div class="sr-empty">${loading ? t("search.loading") : t("search.none")}</div>`;
    box.innerHTML = html;
    box.hidden = false;
    box.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("mousedown", (e) => { e.preventDefault(); choose(items[+b.dataset.i]); }));
  };

  input.addEventListener("input", () => {
    const q = input.value.trim();
    clear.hidden = !input.value;
    clearTimeout(tm);
    if (q.length < 2) { close(); return; }
    render(q, [], true);
    const my = ++seq;
    tm = setTimeout(async () => {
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
  $("#account-btn").onclick = () => openMenu();
  $("#fab-add").onclick = () => openEditor(null);
  $("#pick-done").onclick = finishPick;
  $("#zoom-in").onclick = () => state.map?.zoomBy(1);
  $("#zoom-out").onclick = () => state.map?.zoomBy(-1);
  $("#locate").onclick = () => {
    if (!navigator.geolocation) return toast(t("toast.noGeo"));
    navigator.geolocation.getCurrentPosition(
      (p) => state.map?.flyTo({ lat: p.coords.latitude, lng: p.coords.longitude, zoom: 13 }, mapPadding()),
      () => toast(t("toast.geoDenied")),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
  $("#modal").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });
  bindSheet();
  addEventListener("resize", () => state.map?.resize());
}

function setSnap(s) {
  if (!isMobile() || !s) return;
  $("#panel").dataset.snap = s;
  if (s === "min") $("#panel-scroll").scrollTop = 0;
}

// Bottom-Sheet am Handy: ziehen am Griff oder am Inhalt (wenn oben angekommen),
// rastet ein bei klein / mittel / groß; Tippen auf die Karte klappt es ein.
function bindSheet() {
  const panel = $("#panel"), grab = $("#sheet-grab"), scroller = $("#panel-scroll");
  const order = ["min", "peek", "half", "full"];
  const heights = () => {
    const tab = $("#tabbar").offsetHeight;
    const full = innerHeight - tab - 76;
    return { min: 92, peek: Math.min(262, full), half: Math.round(Math.min(full, innerHeight * 0.56)), full };
  };
  let drag = null;
  const start = (y) => { drag = { y0: y, h0: panel.offsetHeight, h: panel.offsetHeight, moved: 0 }; panel.classList.add("dragging"); };
  const move = (y) => {
    if (!drag) return;
    const H = heights();
    drag.moved = y - drag.y0;
    drag.h = Math.max(64, Math.min(H.full, drag.h0 - drag.moved));
    panel.style.height = drag.h + "px";
  };
  const end = (tap) => {
    if (!drag) return;
    const H = heights(), d = drag; drag = null;
    panel.classList.remove("dragging");
    panel.style.height = "";
    const cur = order.indexOf(panel.dataset.snap);
    if (tap && Math.abs(d.moved) < 6) { panel.dataset.snap = order[cur >= 2 ? 1 : cur + 1]; return; }
    // nächster Rastpunkt in Zugrichtung
    let best = order.reduce((a, k) => (Math.abs(H[k] - d.h) < Math.abs(H[a] - d.h) ? k : a), "min");
    if (Math.abs(d.moved) > 30 && best === order[cur]) best = order[Math.max(0, Math.min(3, cur + (d.moved < 0 ? 1 : -1)))];
    panel.dataset.snap = best;
  };

  grab.addEventListener("pointerdown", (e) => { if (!isMobile()) return; start(e.clientY); grab.setPointerCapture(e.pointerId); });
  grab.addEventListener("pointermove", (e) => move(e.clientY));
  grab.addEventListener("pointerup", () => end(true));
  grab.addEventListener("pointercancel", () => end(false));

  // Ziehen am Inhalt: nach unten, wenn ganz oben gescrollt; nach oben, solange nicht ganz offen
  let ty0 = null, decided = false;
  scroller.addEventListener("touchstart", (e) => { if (!isMobile()) return; ty0 = e.touches[0].clientY; decided = false; }, { passive: true });
  scroller.addEventListener("touchmove", (e) => {
    if (ty0 == null) return;
    const y = e.touches[0].clientY, dy = y - ty0;
    if (!decided) {
      if (Math.abs(dy) < 6) return;
      decided = true;
      const atTop = scroller.scrollTop <= 0;
      if ((dy > 0 && atTop) || (dy < 0 && panel.dataset.snap !== "full")) start(ty0);
    }
    if (drag) { e.preventDefault(); move(y); }
  }, { passive: false });
  scroller.addEventListener("touchend", () => { ty0 = null; end(false); });
  scroller.addEventListener("touchcancel", () => { ty0 = null; end(false); });

  scroller.addEventListener("click", (e) => {
    if (isMobile() && (panel.dataset.snap === "min" || panel.dataset.snap === "peek") && !e.target.closest("button, a, input")) panel.dataset.snap = "half";
  });
}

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
