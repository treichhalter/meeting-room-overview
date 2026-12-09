# Drittanbieter- und Asset-Hinweise

Stand der Prüfung: 09.12.2026

## Projektlizenz

Der eigene Quellcode dieses Projekts wird unter der GNU General Public License
Version 3, nur diese Version (`GPL-3.0-only`), bereitgestellt. Der vollständige
Lizenztext befindet sich in [LICENSE](LICENSE).

## Direkte Abhängigkeiten

Die Versionen entsprechen dem am Prüfungstag versionierten `package-lock.json`.

| Paket | Version | Verwendung | Lizenz | Nachweis |
| --- | ---: | --- | --- | --- |
| `ical.js` | 2.2.1 | Laufzeit: iCalendar-Parsing | MPL-2.0 | [Lizenztext](https://github.com/kewisch/ical.js/blob/main/LICENSE) |
| `concurrently` | 9.2.5 | Entwicklung: parallele Dev-Prozesse | MIT | [Lizenztext](https://github.com/open-cli-tools/concurrently/blob/main/LICENSE) |
| `cross-env` | 7.0.3 | Entwicklung: Umgebungsvariablen | MIT | [Lizenztext](https://github.com/kentcdodds/cross-env/blob/main/LICENSE) |
| `electron` | 39.8.10 | Laufzeitplattform | MIT | [Lizenztext](https://github.com/electron/electron/blob/main/LICENSE) |
| `electron-builder` | 26.18.0 | Build und portable Pakete | MIT | [Lizenztext](https://github.com/electron-userland/electron-builder/blob/master/LICENSE) |
| `typescript` | 5.9.3 | Entwicklung: TypeScript-Compiler | Apache-2.0 | [Lizenztext](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) |
| `vite` | 7.3.8 | Entwicklung: Renderer-Build | MIT | [Lizenztext](https://github.com/vitejs/vite/blob/main/LICENSE.md) |
| `wait-on` | 8.0.5 | Entwicklung: Dev-Start | MIT | [Lizenztext](https://github.com/jeffbski/wait-on/blob/master/LICENSE) |

Die Lizenzfelder der 401 aufgelösten Paketeinträge im Lockfile wurden geprüft;
es gab keinen Eintrag ohne Lizenzangabe. Transitive Pakete enthalten zusätzlich
unter anderem ISC-, BSD-, Apache-2.0-, MPL-2.0-, 0BSD-, BlueOak-1.0.0- und
Python-2.0-Lizenzen. Bei einer Veröffentlichung von Installationspaketen sind
die jeweiligen Lizenz- und Copyright-Hinweise der Abhängigkeiten beizubehalten.
Vor jedem Release soll die Prüfung nach einer Abhängigkeitsaktualisierung erneut
ausgeführt werden.

## Schriften

Im Repository werden keine Schriftdateien (`woff`, `woff2`, `ttf`, `otf` oder
`eot`) verteilt. Es gibt keine `@font-face`-Deklaration, keinen Webfont-Import
und keine CDN-Abhängigkeit. Die Oberfläche verwendet die auf dem Betriebssystem
vorhandenen Systemschriften `Segoe UI`, `Helvetica Neue` und `Arial` mit einem
generischen Fallback.

## Bilder und Icons

Es gibt keine externen Bild- oder Icon-Abhängigkeiten. Die geprüften visuellen
Assets sind:

- `assets/tray-icon.svg`: projektbezogenes SVG für das Tray-Icon;
- Inline-SVG-Pfade in `src/renderer/app.ts`: projektbezogene UI-Icons;
- ein eingebetteter PNG-Fallback für die Windows-Tray-Darstellung sowie ein
  gleichwertiger SVG-Fallback in `src/main/main.ts`.

Es werden keine Icon-Font- oder Bildpakete ausgeliefert. Die genannten Assets
enthalten keine fremden Copyright- oder Markenzeichenhinweise. Die technische
Prüfung kann die ursprüngliche Entstehung eines selbst erstellten Assets nicht
beweisen; bei Übernahme eines Assets aus einer externen Quelle muss dessen
Urheber- und Lizenznachweis vor der Veröffentlichung ergänzt werden.

## Reproduzierbarkeit und Datenschutz

`package-lock.json` pinnt die aufgelösten npm-Versionen. Kalender-URLs,
E-Mail-Adressen, Termine und lokale Zustandsdateien gehören nicht in dieses
Repository; `calendars.example.json` bleibt leer. Generierte Ausgaben und
lokale Abhängigkeiten (`dist/`, `release/`, `node_modules/`) werden ignoriert.
