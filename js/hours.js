// Öffnungszeiten als feste Struktur statt Freitext:
// { mon: { o: "10:00", c: "22:00" }, tue: null (= geschlossen), ... }
import { t, tx, locale } from "./i18n.js";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

// Auswahl in 30-Minuten-Schritten, 24:00 = Mitternacht (Tagesende)
export const TIMES = Array.from({ length: 49 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

export function isStructured(h) {
  return h && typeof h === "object" && DAYS.some((d) => d in h);
}

export function defaultHours() {
  return Object.fromEntries(DAYS.map((d) => [d, { o: "10:00", c: "22:00" }]));
}

export function dayName(d, style = "short") {
  const i = DAYS.indexOf(d); // 1. Jan 2024 war ein Montag
  return new Intl.DateTimeFormat(locale(), { weekday: style }).format(new Date(2024, 0, 1 + i));
}

const same = (a, b) => (!a && !b) || (a && b && a.o === b.o && a.c === b.c);
const span = (v) => (!v ? t("h.closed") : v.o === "00:00" && v.c === "24:00" ? t("h.open24") : `${v.o}–${v.c}`);

// Gruppiert gleiche Tage: [{ label: "Mo–Fr", value: "08:00–20:00" }, …]
export function summarize(h) {
  if (!isStructured(h)) { const s = tx(h); return s ? [{ label: "", value: s }] : []; }
  const groups = [];
  for (const d of DAYS) {
    const last = groups[groups.length - 1];
    if (last && same(last.v, h[d])) last.days.push(d);
    else groups.push({ days: [d], v: h[d] });
  }
  if (groups.length === 1) return [{ label: t("h.daily"), value: span(groups[0].v) }];
  return groups.map((g) => ({
    label: g.days.length === 1 ? dayName(g.days[0]) : `${dayName(g.days[0])}–${dayName(g.days[g.days.length - 1])}`,
    value: span(g.v),
  }));
}

export function isOpenNow(h, now = new Date()) {
  if (!isStructured(h)) return null;
  const d = DAYS[(now.getDay() + 6) % 7];
  const v = h[d];
  if (!v) return false;
  const mins = now.getHours() * 60 + now.getMinutes();
  const toM = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
  const o = toM(v.o), c = toM(v.c);
  return c > o ? mins >= o && mins < c : mins >= o || mins < c; // über Mitternacht
}
