# Musiceditor

Eine clientseitige Web-App zum Laden, Schneiden, Anpassen und Konvertieren von Audiodateien – im Browser oder als Electron-Desktop-App. Die Verarbeitung erfolgt mit FFmpeg und WebAssembly lokal; Audiodateien werden nicht auf einen Server hochgeladen.

## Funktionen

- Laden von MP3, WAV, FLAC, OGG, M4A, AAC, OPUS, WMA und AIFF
- Konvertieren nach MP3, WAV, FLAC, OGG und M4A
- Start und Ende des Ausschnitts per Zahlenfeld oder Mausziehen in der Wellenform festlegen
- Lautstärke zwischen 0 und 200 Prozent anpassen
- Fade-in und Fade-out setzen
- Hintergrundrauschen mit `afftdn` reduzieren
- Vorhandene Übersteuerung mit `adeclip` korrigieren
- Original-Vorschau und Wellenform, sofern die Wiedergabe-Engine das Format dekodieren kann
- Effekt-Vorschau mit eigenem Player
- Speichern der bearbeiteten Datei ohne erneutes Rendern nach der Vorschau
- Lokaler Download der bearbeiteten Datei
- Update-Prüfung über GitHub Releases mit direktem Download-Link

Die maximale Dateigröße beträgt 250 MB. Für die Verarbeitung wird eine aktuelle Laufzeit mit WebAssembly- und Web-Worker-Unterstützung benötigt.

### Ausschnitt und Filter

Ziehe in der Wellenform mit gedrückter Maustaste von einem Start- zu einem Endpunkt. Die Auswahl funktioniert in beide Richtungen; ein einfacher Klick ohne Ziehen verändert sie nicht. Die Zahlenfelder für Start und Ende bleiben verfügbar.

**Rauschunterdrückung** und **Übersteuerung reduzieren** sind standardmäßig ausgeschaltet. Für eine schonende Bearbeitung zunächst niedrige Werte wählen und das Ergebnis anhören. Starke Filter können auch gewünschte Klangbestandteile verändern; bereits stark verzerrte Aufnahmen lassen sich nicht immer vollständig retten.

### Vorschau und Speichern

**Effekt-Vorschau** rendert den gesamten ausgewählten Ausschnitt einmal in der gewählten Ausgabequalität und zeigt einen Player. **Audio speichern** lädt genau dieses Ergebnis herunter, ohne es erneut zu rendern. Ohne vorherige Vorschau rendert der Speicher-Button einmal und lädt anschließend direkt. Nach jeder Einstellungsänderung wird das bisherige Ergebnis verworfen. Die Originaldatei bleibt unverändert; gespeichert wird eine neue Audiodatei.

## Installation unter Debian oder Ubuntu

Die Desktop-Version ist für **64-Bit-Debian und Ubuntu (x86_64)** als installierbares `deb`-Paket konfiguriert.

1. Lade die Datei mit der Endung `.deb` herunter.
2. Öffne sie per Doppelklick und bestätige die Installation. Alternativ geht im Terminal:
   ```bash
   sudo apt install ./Musiceditor-0.3.0-amd64.deb
   ```
3. Starte **Musiceditor** über das Anwendungsmenü.

Die benötigten Systembibliotheken werden bei der Installation über `apt` aufgelöst. Zum Entfernen dient `sudo apt remove musiceditor`.

### Updates suchen

Klicke in der App oben auf **Update suchen**. Bei einer neuen Version erscheint ein Hinweis mit **Download öffnen**. Der Button öffnet die jeweilige GitHub-Release-Seite; die neue `.deb`-Datei wird anschließend wie oben beschrieben installiert.

### Fertige Datei über GitHub erstellen

Der Workflow **Build Debian package** unter **Actions** kann manuell gestartet werden. Nach einem erfolgreichen Lauf liegt die `.deb`-Datei im Artifact **musiceditor-deb** zum Download bereit. GitHub bewahrt dieses Artifact 14 Tage auf.

### Dauerhaftes Release veröffentlichen

Für eine neue Version wird zuerst die `version` in `package.json` erhöht und diese Änderung gemergt. Danach wird derselbe Workflow manuell gestartet und **publish_release** aktiviert. Als `release_tag` wird beispielsweise `v0.3.0` eingetragen; das Feld darf auch leer bleiben, dann wird die aktuelle Paketversion mit einem führenden `v` verwendet. Der Tag muss zur Paketversion passen.

Nur mit aktiviertem **publish_release** erstellt ein zweiter Job ein dauerhaftes GitHub Release mit der `.deb`-Datei. Der normale Build veröffentlicht weiterhin nichts.

### Datei lokal erstellen

```bash
npm install
npm run desktop:build
```

Die Datei wird im Ordner `release` erzeugt und nicht ins Repository committed.

## Entwicklung

### Web

```bash
npm run dev
```

### Electron-Desktop

```bash
npm run desktop:dev
```

Die Skripte `predev`, `predesktop:dev` und `prebuild` kopieren die FFmpeg-Core-Dateien aus der installierten Abhängigkeit nach `public/ffmpeg`. Dadurch werden zur Laufzeit keine CDN-Anfragen benötigt. Vite und Electron binden dabei ausschließlich an `127.0.0.1`.

Für die produktive Desktop-Ausgabe startet Electron einen temporären HTTP-Server ausschließlich auf `127.0.0.1` mit einem zufälligen freien Port. Der Server ist nicht aus dem Netzwerk erreichbar und wird beim Beenden der App geschlossen.

## Prüfungen

```bash
npm run typecheck
npm run check:desktop
npm test
npm run build
npm run desktop:smoke
```

## Web-Produktion

```bash
npm run build
npm run preview
```

Der Inhalt von `dist` kann auf einem statischen Webhost veröffentlicht werden. Bei einer Veröffentlichung in einem Unterverzeichnis muss Vites `base`-Option entsprechend konfiguriert werden.
