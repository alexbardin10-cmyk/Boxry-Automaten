# Boxry Automaten-Karte

Web-App, die alle Boxry Automaten auf einer Karte zeigt: Suche nach Stadt oder Adresse,
Detailansicht mit genauer Adresse, Bewertungen (eine pro Nutzer, jederzeit änderbar),
bis zu 5 Fotos (nur Admins), Sortiment mit Preisen und ein Plus-Button zum Anlegen
neuer Automaten (nur Admins).

Reine statische Dateien, kein Build-Schritt. Läuft auf jedem Webhosting.

## Online stellen (ca. 2 Minuten)

**Netlify Drop (am einfachsten):**
1. https://app.netlify.com/drop öffnen und kostenlos anmelden.
2. Den Ordner `app` (oder die entpackte ZIP) auf die Seite ziehen.
3. Fertig: Netlify zeigt einen Link wie `https://boxry-xyz.netlify.app`. Den kann jeder öffnen.
   Unter „Site configuration → Change site name“ lässt sich z. B. `boxry-automaten` wählen.
   Später kann man eine eigene Adresse wie `karte.boxry.de` verbinden.

Alternativ: GitHub Pages, Vercel oder der eigene Webspace von boxry.de (Ordner hochladen).

## Demo-Konten

| Rolle  | E-Mail           | Passwort |
|--------|------------------|----------|
| Admin  | admin@boxry.de   | boxry    |
| Nutzer | nutzer@boxry.de  | boxry    |

Im Demo-Modus speichert jeder Browser seine eigenen Daten (localStorage).
Was ein Admin anlegt, sieht also zunächst nur er selbst. Für echte, gemeinsame
Daten siehe „Echte Konten“ unten.

## Google Maps einschalten

1. In der Google Cloud Console ein Projekt anlegen, Abrechnung aktivieren
   (Google gibt monatlich Freikontingent, für diese Nutzung meist 0 €).
2. „Maps JavaScript API“ aktivieren und einen API-Key erstellen.
3. Key auf die eigene Domain beschränken (HTTP-Referrer, z. B. `https://boxry-automaten.netlify.app/*`).
4. Optional eine Map-ID mit eigenem Kartenstil anlegen.
5. In `config.js` eintragen: `GOOGLE_MAPS_API_KEY: "..."` (und ggf. `GOOGLE_MAPS_MAP_ID`).

Ohne Key nutzt die App automatisch OpenStreetMap (OpenFreeMap), kostenlos und ohne Anmeldung.

## Echte Konten und gemeinsame Datenbank (nächster Schritt)

Empfohlen: Supabase (kostenloser Tarif reicht).
- Tabellen: `machines`, `products`, `photos` (Storage-Bucket), `ratings` mit
  eindeutigem Schlüssel (`machine_id`, `user_id`) → genau eine Bewertung pro Nutzer.
- Tabelle `profiles` mit Spalte `role` (`admin` | `user`). Row-Level-Security:
  nur `admin` darf `machines`/`photos` schreiben, jeder angemeldete Nutzer nur seine eigene Bewertung.
- Dann `js/store.js` und `js/auth.js` auf Supabase umstellen; die Oberfläche bleibt gleich.

## Vendon-Anbindung (Platzhalter)

`js/vendon.js` ist die vorbereitete Stelle. Sobald der API-Zugang da ist:
1. Kleinen Proxy bauen (z. B. Supabase Edge Function), der den Vendon-Key geheim hält.
2. `config.js → VENDON.ENABLED = true` und `PROXY_URL` setzen.
3. Im Admin-Formular je Automat die Vendon-Geräte-ID eintragen.
Die Sortiment-Ansicht zeigt dann Bestand („7 verfügbar“, „Ausverkauft“) und Live-Preise.

## Dateien

- `index.html`, `styles.css` – Oberfläche
- `config.js` – Schlüssel und Einstellungen
- `js/app.js` – App-Logik (Liste, Detail, Sortiment, Konto, Admin-Formular)
- `js/map.js` – Karte (Google Maps oder OpenStreetMap)
- `js/store.js`, `js/auth.js` – Daten und Konten (Demo-Modus)
- `js/geocode.js` – Orts- und Adresssuche
- `js/vendon.js` – Vendon-Schnittstelle (leer)
- `js/seed.js` – Beispielautomat Pineapple Park mit Sortiment (Beispielpreise)
