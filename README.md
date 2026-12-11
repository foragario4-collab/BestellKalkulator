# Bestell-Kalkulator

Android-App (APK) für Sammelbestellungen nach der WWB-China-Preisliste (11-23).

- Bestelltext einfügen → Produkte, Codes und Mengen werden automatisch erkannt (z. B. „2 mal Retatrutid 10mg“ → RT10 × 2 Kits à $60)
- Bestellungen nach Datum, darin Personen mit eigener Rechnung (Formel, Dollar, Euro)
- Gesamtliste für den Lieferanten: gleiche Codes werden zusammengezählt, ab 10 Stück gilt der 10+ Preis
- Live-Wechselkurs Dollar → Euro (EZB-Tageskurs), Kurs pro Bestellung fixierbar
- DHL-Trackingnummer oder Link → öffnet die DHL-Sendungsverfolgung
- Preisliste mit Suche (431 Produkte: Peptide, Orals, Öle, Cartridges, Raws)

## APK bauen
Jeder Push auf `main` baut die APK automatisch (GitHub Actions → „APK bauen“).
Die fertige APK liegt danach unter **Releases** (direkt am Handy herunterladbar) und als Artefakt im Actions-Lauf.

Die App ist immer mit demselben Schlüssel (`keystore/release.jks`) signiert, damit Updates über die alte Version installiert werden können.
Die Versionsnummer zählt automatisch mit jedem Build hoch. Die App prüft beim Start, ob es ein neueres Release gibt, und bietet das Update direkt an.

## Preisliste ändern
Die Produkte stehen in `app/src/main/assets/products.js`.
