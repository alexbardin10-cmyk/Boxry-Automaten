// Produktbilder: Name aus Vendon -> Bild in assets/products/
// Neues Produkt: Bild als .webp (freigestellt, höchstens 320 px) ablegen und hier eintragen.
// h = Höhe im Automaten, 1 = so hoch wie eine 0,5-l-Flasche. up = Riegel, steht im Automaten hochkant (Bild "…-up.webp"). Quellen: assets/products/QUELLEN.md
const IMAGES = {
  "Augustiner": { f: "augustiner", h: 1 },
  "Balisto Berry": { f: "balisto-berry", h: .84, up: true },
  "BCAA Chiefs Peach": { f: "chiefs-bcaa-peach", h: .74 },
  "Bounty": { f: "bounty", h: .84, up: true },
  "Coca Cola": { f: "coca-cola", h: 1 },
  "Coca Cola Zero": { f: "coca-cola-zero", h: 1 },
  "Corny Big Schoko": { f: "corny-big-schoko", h: .84, up: true },
  "Corny Big Strawberry White Chocolate": { f: "corny-big-strawberry", h: .84, up: true },
  "ESN Proteinshake Vanilla": { f: "esn-shake-vanilla", h: .85 },
  "Fanta Exotic": { f: "fanta-exotic", h: .7 },
  "Haribo Pico Balla": { f: "haribo-pico-balla", h: .9 },
  "Haribo Saure Pommes": { f: "haribo-pommes", h: .9 },
  "Kinder Bueno": { f: "kinder-bueno", h: .84, up: true },
  "Kinder Bueno weiß": { f: "kinder-bueno-white", h: .84, up: true },
  "KitKat": { f: "kitkat", h: .84, up: true },
  "Lift Apfelschorle": { f: "lift-apfelschorle", h: 1 },
  "Lorenz Crunchips": { f: "crunchips", h: .95 },
  "Lorenz Erdnusslocken": { f: "erdnusslocken", h: .95 },
  "Lorenz NicNac's": { f: "nicnacs", h: .84, up: true },
  "M&M Peanut": { f: "mms-peanut", h: .84, up: true },
  "Monster Energy Ultra": { f: "monster-white", h: .8 },
  "Monster White": { f: "monster-white", h: .8 },
  "Mr Brown Vanilla": { f: "mr-brown-vanilla", h: .55 },
  "Paulaner Spezi": { f: "paulaner-spezi", h: 1 },
  "Powerade Mountain Blast": { f: "powerade-mountain-blast", h: 1 },
  "Powerade Rot": { f: "powerade-rot", h: 1 },
  "Powerade Zero": { f: "powerade-zero", h: 1 },
  "Red Bull": { f: "red-bull", h: .7 },
  "Red Bull Normal": { f: "red-bull", h: .7 },
  "Red Bull Sugar Free": { f: "red-bull-sugarfree", h: .7 },
  "Red Bull White": { f: "red-bull-white", h: .7 },
  "Reese's": { f: "reeses", h: .84, up: true },
  "Snickers": { f: "snickers", h: .84, up: true },
  "Twix Salted Caramel": { f: "twix-salted-caramel", h: .84, up: true },
  "VIO Wasser Medium": { f: "vio-medium", h: 1 },
  "VIO Wasser Still": { f: "vio-still", h: 1 },
};

const key = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9ß]+/g, "");
const byKey = new Map(Object.entries(IMAGES).map(([k, v]) => [key(k), v]));

/** @returns {null | {src:string, h:number}} */
export function productImage(name, standing = false) {
  const hit = byKey.get(key(name));
  return hit ? { src: `assets/products/${hit.f}${standing && hit.up ? "-up" : ""}.webp`, h: hit.h } : null;
}
