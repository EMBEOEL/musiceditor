# Musiceditor

Eine clientseitige Web-App zum Laden, Schneiden, Anpassen und Konvertieren von Audiodateien – im Browser oder als Electron-Desktop-App. Die Verarbeitung erfolgt mit FFmpeg und WebAssembly lokal; Audiodateien werden nicht auf einen Server hochgeladen.

## Funktionen

- Laden von MP3, WAV, FLAC, OGG, M4A, AAC, OPUS, WMA und AIFF
- Konvertieren nach MP3, WAV, FLAC, OGG und M4A
- Start und Ende des Ausschnitts festlegen
- Lautstärke zwischen 0 und 200 Prozent anpassen
- Fade-in und Fade-out setzen
- Original-Vorschau und Wellenform, sofern die Wiedergabe-Engine das Format dekodieren kann
- Lokaler Download der bearbeiteten Datei

Die maximale Dateigröße beträgt 250 MB. Für die Verarbeitung wird eine aktuelle Laufzeit mit WebAssembly- und Web-Worker-Unterstützung benötigt.

## Web-Entwicklung

```bash
npm install
npm run dev
```

Die Skripte `predev` und `prebuild` kopieren die FFmpeg-Core-Dateien aus der installierten Abhängigkeit nach `public/ffmpeg`. Dadurch werden zur Laufzeit keine CDN-Anfragen benötigt.

## Linux-Desktop-App

Die Desktop-Version ist für Linux x86_64 konfiguriert.

### Entwicklungsmodus

```bash
npm run desktop:dev
```

Das Skript startet Vite und Electron. Beide Prozesse binden ausschließlich an `127.0.0.1`.

### AppImage erstellen

```bash
npm run desktop:build
```

Das AppImage wird im Ordner `release` erzeugt und nicht ins Repository committed. Unter Linux kann es anschließend direkt gestartet werden:

```bash
chmod +x release/Musiceditor-0.1.0-x86_64.AppImage
./release/Musiceditor-0.1.0-x86_64.AppImage
```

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
