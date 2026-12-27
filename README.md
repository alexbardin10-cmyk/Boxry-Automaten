# Boxry Automaten-Karte

Web-App, die alle Boxry Automaten auf einer Karte zeigt. Jeder kann sie ohne Konto
nutzen (Gastzugang). Leiste unten: QR-Rabatt, Standorte, Produktwünsche.
Standorte: Suche nach Stadt oder Adresse, genaue Adresse, Bewertungen (eine pro Gerät,
jederzeit änderbar), Sortiment mit Preisen.
Nur das Team-Konto (info@boxry.de, Login über das Menü oben rechts) kann Standorte anlegen,
bearbeiten, Fotos hochladen (max. 5) und das QR-Angebot ändern.
Sprache: automatisch die Gerätesprache (EN, DE, FR, ES, IT), sonst Englisch. Umschaltbar im Menü.

Live: https://alexbardin10-cmyk.github.io/Boxry-Automaten/

Reine statische Dateien, kein Build-Schritt. Läuft auf jedem Webhosting.

## Online stellen (ca. 2 Minuten)

**Netlify Drop (am einfachsten):**
1. https://app.netlify.com/drop öffnen und kostenlos anmelden.
2. Den Ordner `app` (oder die entpackte ZIP) auf die Seite ziehen.
3. Fertig: Netlify zeigt einen Link wie `https://boxry-xyz.netlify.app`. Den kann jeder öffnen.
   Unter „Site configuration → Change site name“ lässt sich z. B. `boxry-automaten` wählen.
   Später kann man eine eigene Adresse wie `karte.boxry.de` verbinden.

Aktuell gehostet über GitHub Pages: Jeder Push auf `main` ist nach 1–2 Minuten online.

## Zugang

- Gäste: kein Login nötig.
- Admin: info@boxry.de. Die Anmeldung läuft über Supabase, das Passwort steht nicht im Code.
- Noch speichert jeder Browser seine eigenen Daten (localStorage). Damit Standorte, Bewertungen
  und Wünsche für alle gleich sind, braucht es eine gemeinsame Datenbank (siehe unten).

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

## Vendon-Anbindung

Bestand und Preise kommen live aus Vendon: Der Boxry-Server holt sie alle 30 Minuten, die App fragt nur
den Server (`js/vendon.js`). Der Vendon-Schlüssel liegt nur auf dem Server und gehört nie in dieses Projekt.

- Zuordnung Automat → Vendon-Geräte-ID: im Admin-Formular oder in `config.js` unter `VENDON.MACHINES`.
- Verbundene Automaten zeigen Bestand („7 verfügbar“, „Ausverkauft“) und Live-Preise statt der gepflegten Liste.
- Ist der Server nicht erreichbar oder der Bestand älter als 3 Stunden, erscheint wieder die gepflegte Liste.
- Abschalten: `VENDON.ENABLED = false`.

### Automaten-Ansicht und Produktbilder

- „Sortiment“ zeigt verbundene Automaten wie in echt: Reihe A oben, Platz 0 links (Fachnummern aus Vendon).
  Umbelegungen in Vendon erscheinen automatisch. Daneben gibt es weiter die Liste mit Suche.
- Bilder liegen in `assets/products/`, die Zuordnung Produktname → Bild steht in `js/product-images.js`.
  Ohne Bild erscheint ein Schild mit dem Produktnamen.
- Die Fotos stammen von Open Food Facts (CC BY-SA). Quellen: `assets/products/QUELLEN.md`, der Hinweis unter dem Sortiment muss bleiben.

## Dateien

- `index.html`, `styles.css` – Oberfläche
- `config.js` – Schlüssel und Einstellungen
- `js/app.js` – App-Logik (Liste, Detail, Sortiment, Konto, Admin-Formular)
- `js/map.js` – Karte (Google Maps oder OpenStreetMap)
- `js/store.js`, `js/auth.js` – Daten und Admin-Login
- `js/i18n.js` – Texte in allen Sprachen
- `js/geocode.js` – Orts- und Adresssuche
- `js/vendon.js` – Vendon-Schnittstelle
- `js/machine-view.js` – Automaten-Ansicht
- `js/product-images.js` – Zuordnung der Produktbilder
- `js/seed.js` – Beispielautomat Pineapple Park mit Sortiment (Beispielpreise)

## E-Mail-Benachrichtigungen

Neue/geänderte Bewertungen und Feedback gehen per E-Mail an `NOTIFY_EMAIL` in `config.js`
(info@boxry.de), über den kostenlosen Dienst FormSubmit (`js/notify.js`).
Beim ersten Absenden kommt eine Bestätigungs-Mail von FormSubmit an info@boxry.de.
Erst nach Klick auf „Activate Form“ werden die Benachrichtigungen zugestellt.

## Öffnungszeiten

Werden pro Wochentag mit Schalter und Uhrzeit-Auswahl (30-Minuten-Schritte) gepflegt
(`js/hours.js`). Die App zeigt automatisch „Jetzt geöffnet/geschlossen“.

## Kundenkonten und Betreiber (Update 2)

1. `supabase/migration-02-accounts.sql` im Supabase SQL Editor ausführen.
2. Supabase → Authentication → URL Configuration: **Site URL** und **Redirect URL** auf
   `https://alexbardin10-cmyk.github.io/Boxry-Automaten/` setzen (sonst führen die Bestätigungs-Links ins Leere).
3. Rollen: Gäste ohne Konto · Kunden (Registrierung mit E-Mail-Bestätigung, Passwort ab 6 Zeichen) ·
   Betreiber-Admins (Tabelle `tenant_members`, dürfen nur Automaten ihres Betreibers pflegen) · Super-Admin (`admins`).
4. Neuen Betreiber anlegen: siehe Kommentar am Ende der Migrationsdatei.
5. Der eingebaute Supabase-Mailversand ist auf wenige Mails pro Stunde begrenzt. Für den echten Betrieb unter
   Authentication → Emails → SMTP Settings einen eigenen Absender (z. B. info@boxry.de) eintragen.
