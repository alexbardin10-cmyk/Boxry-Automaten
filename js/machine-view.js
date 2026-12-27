// Automaten-Ansicht: Fächer so angeordnet wie im echten Automaten.
// Reihe A ist oben, Platz 0 ist links (Fachnummern aus Vendon, z. B. "B4").
import { escapeHtml as esc } from "./map.js";
import { productImage } from "./product-images.js";

const BALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#c8f031"/><g fill="#7ea012"><circle cx="12" cy="6.5" r="1.4"/><circle cx="7" cy="10" r="1.4"/><circle cx="17" cy="10" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="8.5" cy="15.5" r="1.4"/><circle cx="15.5" cy="15.5" r="1.4"/></g></svg>';

/** Bild eines Produkts, ohne Bild ein Schild mit dem Namen */
export function productPicture(name, standing = false) {
  const img = productImage(name, standing);
  if (img) return `<img src="${img.src}" alt="" loading="lazy" decoding="async" style="--h:${img.h}">`;
  if (/pickleball/i.test(name)) return `<span class="pic-ball">${BALL}</span>`;
  return `<span class="pic-none" data-i="${esc(String(name || "").trim().charAt(0))}">${esc(name)}</span>`;
}

/** Einträge aus Vendon -> Reihen mit Plätzen: [{ row, cols, cells: [{ slot, start, span, entry }] }] */
export function shelves(layout) {
  const rows = new Map();
  layout.forEach((entry, index) => entry.slots.forEach((slot) => {
    const row = slot[0], pos = Number(slot.slice(1));
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push({ slot, pos, index });
  }));
  return [...rows.keys()].sort().map((row) => {
    const cells = rows.get(row).sort((a, b) => a.pos - b.pos);
    // Nur gerade Nummern (0, 2, 4 …): Die Fächer sind doppelt so breit
    const wide = cells.length > 1 && cells.every((c) => c.pos % 2 === 0);
    const span = wide ? 2 : 1;
    return { row, cols: cells[cells.length - 1].pos + span, cells: cells.map((c) => ({ ...c, start: c.pos + 1, span })) };
  });
}

export function machineHtml(layout, { price, slotLabel, soldOut }) {
  return `<div class="vm"><div class="vm-glass">${shelves(layout).map((r) => `
    <div class="vm-row" style="--cols:${r.cols}">${r.cells.map((c) => {
      const e = layout[c.index], out = e.stock != null && e.stock <= 0;
      const label = `${e.name}, ${slotLabel(c.slot)}, ${out ? soldOut : price(e.price)}`;
      return `<button type="button" class="vm-slot${out ? " is-out" : ""}" data-e="${c.index}" data-slot="${c.slot}" style="grid-column:${c.start}/span ${c.span}" aria-label="${esc(label)}">
        <span class="vm-pic">${productPicture(e.name, true)}</span><span class="vm-tag">${price(e.price)}</span></button>`;
    }).join("")}</div>`).join("")}</div></div>`;
}
