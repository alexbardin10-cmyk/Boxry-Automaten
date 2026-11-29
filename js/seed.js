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
    lat: 48.14405,
    lng: 11.52638,
    locationHint: "Im Eingangsbereich, direkt neben der Garderobe",
    description:
      "Unser erster Standort. Kalte Getränke, Energy und Snacks für Sport und Events im Pineapple Park.",
    hours: "Mo–So, 10:00–22:00",
    vendonId: "",
    photos: [],
    products: [
      { id: "p1", group: "Getränke", name: "Coca-Cola", size: "0,5 l", price: 2.5 },
      { id: "p2", group: "Getränke", name: "Coca-Cola Zero", size: "0,5 l", price: 2.5 },
      { id: "p3", group: "Getränke", name: "Fanta Orange", size: "0,5 l", price: 2.5 },
      { id: "p4", group: "Getränke", name: "Gerolsteiner Naturell", size: "0,5 l", price: 1.8 },
      { id: "p5", group: "Getränke", name: "Red Bull", size: "0,25 l", price: 3.0 },
      { id: "p6", group: "Getränke", name: "Monster Energy Ultra", size: "0,5 l", price: 3.2 },
      { id: "p7", group: "Getränke", name: "Powerade Mountain Blast", size: "0,5 l", price: 2.8 },
      { id: "p8", group: "Snacks", name: "Snickers", size: "50 g", price: 1.8 },
      { id: "p9", group: "Snacks", name: "Twix", size: "50 g", price: 1.8 },
      { id: "p10", group: "Snacks", name: "Kinder Bueno", size: "43 g", price: 1.9 },
      { id: "p11", group: "Snacks", name: "Haribo Goldbären", size: "100 g", price: 2.0 },
      { id: "p12", group: "Snacks", name: "Pringles Original", size: "40 g", price: 2.2 },
      { id: "p13", group: "Protein & Fitness", name: "ESN Designer Bar Crunchy", size: "45 g", price: 3.5 },
      { id: "p14", group: "Protein & Fitness", name: "Barebells Salty Peanut", size: "55 g", price: 3.5 },
      { id: "p15", group: "Protein & Fitness", name: "Multipower Protein Shake", size: "0,5 l", price: 3.9 },
    ],
    createdAt: "2026-11-29T12:00:00Z",
  },
];

export const DEMO_USERS = [
  { id: "u-admin", email: "admin@boxry.de", password: "boxry", name: "Boxry Team", role: "admin" },
  { id: "u-demo", email: "nutzer@boxry.de", password: "boxry", name: "Lena", role: "user" },
];
