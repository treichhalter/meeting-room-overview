# meetingroom-overview

## Zweck

`meetingroom-overview` ist eine portable Electron-Anwendung zur Übersicht von Sitzungszimmer-Kalendern. Kalenderquellen werden über die Oberfläche verwaltet und dürfen nicht fest im TypeScript-Code verdrahtet werden.

## AI Software Factory

Die übergeordnete AI Software Factory (Harness) begrenzt die Entwicklung bewusst auf einen kleinen, nachvollziehbaren Rahmen. Die verbindlichen Regeln stehen in [ai-software-factory.json](ai-software-factory.json); der Prüflauf wird mit folgendem Befehl ausgeführt:

```powershell
npm.cmd run factory:check
```

Die AI Software Factory prüft:

- den Projektnamen und die erwartete Projektstruktur;
- die erforderlichen Dateien und die konfigurierten Entwicklungsgrenzen;
- die Standardwerte 07:00–17:00, 15-Minuten-Raster und 5-Minuten-Synchronisation;
- das Fehlen offensichtlicher lokaler Geheimnisdateien;
- TypeScript-Typen und den Produktions-Build.

## Entwicklungsgrenzen

- Technologie bleibt bei Electron, TypeScript, Vite und `ical.js`, sofern keine ausdrückliche Freigabe für eine Erweiterung vorliegt.
- Neue Runtime-Abhängigkeiten werden nicht ohne vorherige Klärung ergänzt.
- Kalenderdaten, URLs und E-Mail-Adressen werden ausschliesslich über die GUI im lokalen Einstellungszustand gespeichert. `calendars.example.json` bleibt leer und darf keine realen Kalender-URLs oder Firmendaten enthalten.
- Die App bleibt portable und benötigt keine Installation.
- Der Hintergrundbetrieb über das Tray-Icon, manueller Sync, 5-Minuten-Auto-Sync, Tages- und Wochenansicht bleiben erhalten.
- Freie Zeiten werden standardmässig im Arbeitsfenster 07:00–17:00 Uhr und im 15-Minuten-Raster berechnet.
- Keine Passwörter, Tokens, Zertifikate oder anderen geheimen Werte im Repository speichern.
- Generierte Verzeichnisse (`dist/`, `release/`, `node_modules/`) werden nicht versioniert.

## Qualitätsprüfung

Vor einer Übergabe mindestens ausführen:

```powershell
npm.cmd run factory:check
```

Bei Änderungen an der Windows-Ausgabe zusätzlich:

```powershell
npm.cmd run dist:win
```

