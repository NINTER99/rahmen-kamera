# Rahmen – Kamera

Eigene Kamera-Web-App fürs iPhone, angelehnt an „Framed“:

- **Scan ✦**: erkennt das Motiv (auf dem Handy, nichts wird hochgeladen), zeigt den idealen Rahmen nach der Drittel-Regel und sagt, wohin du schwenken/zoomen sollst. Rahmen gelb + Auslöser gelb = „Bereit“.
- **Eigener Rahmen**: im Sucher einen Rahmen ziehen – er folgt dem Motiv. Ecke unten rechts = Größe.
- **Wasserwaage** (gerade + flach von oben), Raster, Formate 9:16 / 3:4 / 4:5 / 1:1, .5x/1x/2x, Frontkamera, Timer, Belichtung, Bildschirm-Blitz.
- **Posen**: Sie / Er / Paare / Freunde, Live-Guide mit Trefferquote, „Pose kopieren“ aus eigenem Foto.
- **Editor**: Looks (Film-Presets), Anpassen, Effekte (Körnung, Halation, Glühen, Lichtleck, Kratzer, Staub, Vignette, Bewegung), Rahmen (Schlicht, Weiß, Papier, Schwarz, Negativ, Daten), Datumsstempel, Zuschnitt mit Auto-Scan.
- **Kontaktbogen**: alle Fotos + Bearbeitungen bleiben lokal im Browser.

## Starten
1. Repo auf **Public** stellen (Settings → General → Danger Zone → Change visibility).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
3. Nach 1–2 Minuten in Safari öffnen: `https://<name>.github.io/rahmen-kamera/` → Teilen → „Zum Home-Bildschirm“.

Erkennung: MediaPipe Tasks Vision (Apache-2.0), Modelle EfficientDet-Lite0 und Pose Landmarker Lite.
