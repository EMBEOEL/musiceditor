# Musiceditor

Eine clientseitige Web-App zum Laden, Schneiden, Anpassen und Konvertieren von Audiodateien. Die Verarbeitung erfolgt mit FFmpeg und WebAssembly direkt im Browser; Audiodateien werden nicht auf einen Server hochgeladen.

## Funktionen

- Laden von MP3, WAV, FLAC, OGG, M4A, AAC, OPUS, WMA und AIFF
- Konvertieren nach MP3, WAV, FLAC, OGG und M4A
- Start und Ende des Ausschnitts festlegen
- Lautstärke zwischen 0 und 200 Prozent anpassen
- Fade-in und Fade-out setzen
- Original-Vorschau und Wellenform, sofern der Browser das Format dekodieren kann
- Lokaler Download der bearbeiteten Datei

Die maximale Dateigröße beträgt 250 MB. Für die Verarbeitung wird ein aktueller Browser mit WebAssembly- und Web-Worker-Unterstützung benötigt.

## Entwicklung

```bash
npm install
npm run dev
```

Die Skripte `predev` und `prebuild` kopieren die FFmpeg-Core-Dateien aus der installierten Abhängigkeit nach `public/ffmpeg`. Dadurch werden zur Laufzeit keine CDN-Anfragen benötigt.

## Prüfungen

```bash
npm run typecheck
npm test
npm run build
```

## Produktion

```bash
npm run build
npm run preview
```

Der Inhalt von `dist` kann auf einem statischen Webhost veröffentlicht werden. Bei einer Veröffentlichung in einem Unterverzeichnis muss Vites `base`-Option entsprechend konfiguriert werden.
