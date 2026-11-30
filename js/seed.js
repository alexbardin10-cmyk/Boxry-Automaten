// Beispieldaten für den Demo-Modus.
// Preise und Sortiment sind Beispielwerte, bis Vendon angebunden ist.

export const SEED_MACHINES = [
  {
    id: "pineapple-park",
    name: "Pineapple Park",
    category: "kombi",
    street: "Arnulfstraße 195",
    zip: "80634",
    city: "München",
    country: "DE",
    lat: 48.14405,
    lng: 11.52638,
    locationHint: { en: "In the entrance area, right next to the cloakroom", de: "Im Eingangsbereich, direkt neben der Garderobe" },
    description: {
      en: "Our first location. Cold drinks, energy drinks and snacks for sports and events at Pineapple Park.",
      de: "Unser erster Standort. Kalte Getränke, Energy und Snacks für Sport und Events im Pineapple Park.",
    },
    hours: { mon: { o: "10:00", c: "22:00" }, tue: { o: "10:00", c: "22:00" }, wed: { o: "10:00", c: "22:00" }, thu: { o: "10:00", c: "22:00" }, fri: { o: "10:00", c: "22:00" }, sat: { o: "10:00", c: "22:00" }, sun: { o: "10:00", c: "22:00" } },
    vendonId: "",
    photos: [],
    products: [
      { id: "p1", group: "drinks", name: "Coca-Cola", size: "0,5 l", price: 2.5 },
      { id: "p2", group: "drinks", name: "Coca-Cola Zero", size: "0,5 l", price: 2.5 },
      { id: "p3", group: "drinks", name: "Fanta Orange", size: "0,5 l", price: 2.5 },
      { id: "p4", group: "drinks", name: "Gerolsteiner Naturell", size: "0,5 l", price: 1.8 },
      { id: "p5", group: "drinks", name: "Red Bull", size: "0,25 l", price: 3.0 },
      { id: "p6", group: "drinks", name: "Monster Energy Ultra", size: "0,5 l", price: 3.2 },
      { id: "p7", group: "drinks", name: "Powerade Mountain Blast", size: "0,5 l", price: 2.8 },
      { id: "p8", group: "snacks", name: "Snickers", size: "50 g", price: 1.8 },
      { id: "p9", group: "snacks", name: "Twix", size: "50 g", price: 1.8 },
      { id: "p10", group: "snacks", name: "Kinder Bueno", size: "43 g", price: 1.9 },
      { id: "p11", group: "snacks", name: "Haribo Goldbären", size: "100 g", price: 2.0 },
      { id: "p12", group: "snacks", name: "Pringles Original", size: "40 g", price: 2.2 },
      { id: "p13", group: "protein", name: "ESN Designer Bar Crunchy", size: "45 g", price: 3.5 },
      { id: "p14", group: "protein", name: "Barebells Salty Peanut", size: "55 g", price: 3.5 },
      { id: "p15", group: "protein", name: "Multipower Protein Shake", size: "0,5 l", price: 3.9 },
    ],
    createdAt: "2026-11-29T12:00:00Z",
  },
];

// Beispielangebot für den QR-Rabatt (vom Admin änderbar)
export const SEED_OFFER = {
  title: { en: "10% off your next snack", de: "10 % auf deinen nächsten Snack" },
  sub: { en: "Valid at all Boxry machines", de: "Gültig an allen Boxry Automaten" },
  code: "BOXRY10",
};

// Treue-Status: ab "min" Käufen gilt die Stufe. Als Admin in der App änderbar.
export const SEED_LOYALTY = {
  tiers: [
    { id: "bronze", name: "Bronze", min: 10, discount: 10, perk: "" },
    { id: "silver", name: "Silber", min: 50, discount: 25, perk: "" },
    { id: "gold", name: "Gold", min: 150, discount: 25, perk: "Gratisprodukt" },
  ],
};
