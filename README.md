# Meeting Room Overview

Portable Kalenderübersicht für veröffentlichte Outlook-/iCalendar-Kalender.

## Technologiewahl

- TypeScript
- Electron 39
- Vite
- iCalendar-Parsing mit ical.js
- Electron Tray mit Hintergrundbetrieb
- electron-builder für portable Windows-, Linux- und macOS-Ausgaben

Die Anwendung benötigt keine Installation. Für Windows gibt es eine portable EXE, für Linux ein AppImage und für macOS ein ZIP mit einer direkt startbaren `.app` für Apple Silicon und Intel.

## Funktionen

- Übersicht der freien und belegten Sitzungszimmer
- Tagesansicht standardmässig von 07:00 bis 17:00 Uhr
- Wochenansicht von Montag bis Sonntag
- 15-Minuten-Raster für die Berechnung freier Zeitfenster
- Manueller Sync
- Automatischer Sync, standardmässig alle 5 Minuten
- Kalenderquellen hinzufügen, bearbeiten, aktivieren/deaktivieren und entfernen
- E-Mail-Adresse des Sitzungszimmers aus iCalendar übernehmen oder in den Einstellungen manuell hinterlegen
- E-Mail-Adresse über ein Kopier-Icon in Übersicht, Tages- und Wochenansicht in die Zwischenablage kopieren
- Tray-Menü zum Öffnen, Synchronisieren und Beenden
- Lokaler Cache der zuletzt geladenen Kalenderdaten
- optionaler Start beim Systemstart

## Entwicklung

    npm.cmd install
    npm.cmd run dev

Für eine Produktionsprüfung:

    npm.cmd run typecheck
    npm.cmd run build
    npm.cmd run factory:check

Die AI Software Factory in `ai-software-factory.json` und `scripts/ai-software-factory-check.mjs` begrenzt die erlaubte Projektstruktur, prüft die zentralen Standardwerte und führt Typecheck sowie Produktions-Build aus. Die Entwicklungsregeln stehen in `AGENTS.md`.

## Portable Builds

    npm.cmd run dist:win
    npm run dist:linux
    npm run dist:mac

Die Windows-Ausgabe liegt unter `release/meetingroom-overview.exe`. Auf macOS erzeugt `npm run dist:mac` das Archiv `release/meetingroom-overview-mac-universal.zip`. ZIP entpacken und `Meeting Room Overview.app` öffnen.

## GitHub-Releases

Pull Requests und Änderungen auf `main` werden über GitHub Actions geprüft. Ein Release wird mit einem SemVer-Tag ausgelöst, beispielsweise:

    git tag v0.1.1
    git push origin v0.1.1

Die Release-Pipeline übernimmt die Version aus dem Tag, prüft das Projekt und erstellt portable Ausgaben für Windows, Linux und macOS. Anschliessend werden die Artefakte an eine GitHub Release angehängt und die Release Notes automatisch aus den Änderungen und Pull Requests generiert.

Unter **Actions → Release → Run workflow** lässt sich dieselbe Pipeline mit einer Versionsnummer testen. Sie prüft alle drei Pakete und stellt sie als Workflow-Artefakte bereit. Ein Tag-Push löst die Veröffentlichung aus.

### macOS-Signatur und Notarisierung

Für einen regulären Start nach dem Download verwendet der GitHub-Workflow die folgenden Actions-Secrets.

- `MAC_CSC_LINK` enthält das Base64-kodierte Developer-ID-Application-Zertifikat mit privatem Schlüssel als `.p12`.
- `MAC_CSC_KEY_PASSWORD` enthält das Passwort der `.p12`-Datei.
- `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` und `APPLE_TEAM_ID` ermöglichen die Notarisierung bei Apple.

Ohne `MAC_CSC_LINK` erhält die App eine Ad-hoc-Signatur. Für vertrauenswürdige Downloads kann macOS nach dem ersten Öffnungsversuch unter **Systemeinstellungen → Datenschutz & Sicherheit** die Option **Dennoch öffnen** anbieten. [Apple-Support](https://support.apple.com/de-de/102445)

## Kalenderquellen

Es gibt keine vorab konfigurierten Kalender im Repository. `calendars.example.json` dokumentiert lediglich die leere Ausgangskonfiguration. Kalenderquellen und ihre E-Mail-Adressen werden in der App über «Kalender verwalten» erfasst und ausschliesslich in der lokalen Zustandsdatei gespeichert. Im portablen Betrieb liegt diese als `sitzungszimmer-uebersicht.json` neben der EXE; ansonsten verwendet Electron `settings.json` im Benutzer-Datenverzeichnis.

Outlook-Published-Links mit calendar.html werden beim Abruf automatisch auf den zugehörigen öffentlichen .ics-Feed umgeleitet. Direkte .ics-URLs werden ebenfalls unterstützt.

Die Daten werden lokal verarbeitet. Bei einem nicht erreichbaren Kalender bleiben die zuletzt geladenen Termine erhalten und der Fehler wird je Quelle angezeigt.

Wenn ein iCalendar-Feed eines Ereignisses eine Organizer-, Teilnehmer- oder Ortsangabe mit E-Mail-Adresse enthält, wird die erkannte E-Mail-Adresse der Kalenderquelle zugeordnet. Andernfalls kann sie in «Kalender verwalten» manuell erfasst werden. Die Adresse wird zusammen mit der Kalenderquelle im lokalen JSON-Zustand gespeichert.

## Lizenzen und Assets

Der Quellcode steht unter GPL-3.0-only. Die Lizenz- und Asset-Prüfung ist in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) dokumentiert.
