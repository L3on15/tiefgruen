# Tiefgrün
Postapokalyptisches Bunkerspiel in 3D für eine Person: graben, bauen, anbauen, kochen, eigene Sorten züchten.

- Start: `index.html` über einen Webserver, z. B. GitHub Pages. Auf dem Handy „Zum Home-Bildschirm“ wählen.
- Steuerung: tippen (graben, säen, ernten), ziehen verschiebt, zwei Finger zoomen, ⟳ dreht, ▲▼ wechselt die Ebene.
- Spielstand liegt nur im Browser des Geräts.

| Datei | Inhalt |
|---|---|
| rules.js | Spielregeln |
| view.js | 3D-Ansicht und Gesten |
| ui.js | Menüs |
| models.json | 3D-Modelle von KayKit (CC0, siehe models.LICENSE.txt), als GLB verpackt |

Fremdcode/Schriften: three.js (MIT, siehe three.LICENSE.txt), Fraunces und Nunito (OFL).

## Nebelland (Ordner `neu/`)
Eigene Basis mit Mauer, Außenbunker mit Vorräten, frei begehbare Stadt. Adresse: `…/tiefgruen/neu/`
- `rules.js` Spielregeln ohne Grafik, `game.js` 3D und Bedienung, `models.json` KayKit-Modelle (siehe Lizenzdatei)
