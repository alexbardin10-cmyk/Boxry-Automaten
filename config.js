// Boxry Automaten-Karte – zentrale Einstellungen
// ------------------------------------------------------------
// Hier werden später nur Schlüssel eingetragen. Der restliche Code
// muss dafür nicht angefasst werden.

window.BOXRY_CONFIG = {
  // Google Maps: API-Key aus der Google Cloud Console eintragen
  // (Maps JavaScript API aktivieren, Key auf die eigene Domain beschränken).
  // Leer = die App nutzt die kostenlose OpenStreetMap-Karte (OpenFreeMap).
  GOOGLE_MAPS_API_KEY: "",
  // Optional: Map-ID aus der Google Cloud Console für einen eigenen Kartenstil.
  GOOGLE_MAPS_MAP_ID: "DEMO_MAP_ID",

  // E-Mail-Adresse für Benachrichtigungen (neue Bewertung, Feedback).
  NOTIFY_EMAIL: "info@boxry.de",

  // Startansicht der Karte (München)
  START_CENTER: { lat: 48.1405, lng: 11.5480 },
  START_ZOOM: 12,

  // Vendon: Bestand und Preise live, siehe js/vendon.js. Der Boxry-Server holt die Daten.
  // Den Vendon-API-Key NIE hier im Browser-Code ablegen.
  VENDON: {
    ENABLED: true,
    PROXY_URL: "https://92-5-173-180.sslip.io/public/vendon",
    // Automat in der App -> Vendon-Geräte-ID (gilt, wenn im Admin-Formular keine steht)
    MACHINES: {
      "pineapple-park": "520741",
      "lucky-star-das-anders-zbvz": "549613",
      "casa-padel-johanneskirchen-cjv6": "574308",
    },
  },

  // Echte Konten & gemeinsame Datenbank (später): Supabase-Projekt eintragen.
  // Solange leer, läuft die App im Demo-Modus und speichert im Browser.
  SUPABASE: {
    URL: "https://jxpbbqzlmeoijxyyykeu.supabase.co",
    // Öffentlicher Schlüssel (darf im Browser stehen; Schutz über Row-Level-Security)
    ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4cGJicXpsbWVvaWp4eXl5a2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5ODA1MjIsImV4cCI6MjExMTU1NjUyMn0.zDPPBh3GuIwcMSBUpaNhX2i2kVaPiIcFFOVLhd49dY8",
  },
};
