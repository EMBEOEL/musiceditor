import {
  AlertCircle,
  AudioLines,
  CheckCircle2,
  Clock3,
  Download,
  FileAudio,
  LoaderCircle,
  Scissors,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { UpdateControl } from "./components/UpdateControl";
import { UploadZone } from "./components/UploadZone";
import { Waveform } from "./components/Waveform";
import {
  clamp,
  formatBytes,
  formatTime,
  getOutputFormat,
  OUTPUT_FORMATS,
  validateAudioFile,
  validateAudioSettings,
} from "./lib/audio";
import type { AudioSettings, OutputFormat } from "./lib/audio";
import { downloadBlob } from "./lib/download";
import { convertAudio, probeAudioDuration } from "./lib/ffmpeg";
import type { ConversionResult } from "./lib/ffmpeg";

type EditorStatus = "idle" | "analyzing" | "ready" | "processing";
type RenderPurpose = "preview" | "save";

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [volume, setVolume] = useState(100);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [noiseReduction, setNoiseReduction] = useState(0);
  const [declip, setDeclip] = useState(0);
  const [format, setFormat] = useState<OutputFormat>("mp3");
  const [bitrate, setBitrate] = useState(192);
  const [status, setStatus] = useState<EditorStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [renderPurpose, setRenderPurpose] = useState<RenderPurpose | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const loadSequence = useRef(0);

  const selectedFormat = getOutputFormat(format);
  const selectionDuration = Math.max(0, end - start);
  const isBusy = status === "analyzing" || status === "processing";
  const step = duration >= 1 ? 0.1 : 0.01;
  const settings: AudioSettings = {
    start,
    end,
    volume,
    fadeIn,
    fadeOut,
    noiseReduction,
    declip,
    format,
    bitrate,
  };
  const settingsError =
    file && duration > 0 ? validateAudioSettings(settings) : null;

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!result) {
      setResultUrl(null);
      return;
    }
    const url = URL.createObjectURL(result.blob);
    setResultUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);

  useEffect(() => {
    setResult(null);
    setProgress(0);
    setRenderPurpose(null);
  }, [
    start,
    end,
    volume,
    fadeIn,
    fadeOut,
    noiseReduction,
    declip,
    format,
    bitrate,
  ]);

  async function openFile(selectedFile: File) {
    const validationError = validateAudioFile(selectedFile);
    if (validationError) {
      setError(validationError);
      return;
    }

    const sequence = ++loadSequence.current;
    setFile(selectedFile);
    setDuration(0);
    setStart(0);
    setEnd(0);
    setVolume(100);
    setFadeIn(0);
    setFadeOut(0);
    setNoiseReduction(0);
    setDeclip(0);
    setResult(null);
    setProgress(0);
    setRenderPurpose(null);
    setError(null);
    setStatus("analyzing");

    try {
      const nextDuration = await probeAudioDuration(selectedFile);
      if (sequence !== loadSequence.current) {
        return;
      }
      setDuration(nextDuration);
      setEnd(nextDuration);
      setStatus("ready");
    } catch {
      if (sequence !== loadSequence.current) {
        return;
      }
      setStatus("ready");
      setError(
        "Die Audiodatei konnte nicht gelesen werden. Prüfe das Format oder versuche eine andere Datei.",
      );
    }
  }

  function resetFile() {
    if (isBusy) {
      return;
    }
    loadSequence.current += 1;
    setFile(null);
    setDuration(0);
    setStart(0);
    setEnd(0);
    setVolume(100);
    setFadeIn(0);
    setFadeOut(0);
    setNoiseReduction(0);
    setDeclip(0);
    setResult(null);
    setProgress(0);
    setRenderPurpose(null);
    setError(null);
    setStatus("idle");
  }

  function changeSelection(nextStart: number, nextEnd: number) {
    const nextDuration = Math.max(0, nextEnd - nextStart);
    setStart(nextStart);
    setEnd(nextEnd);
    setFadeIn((value) => Math.min(value, nextDuration));
    setFadeOut((value) => Math.min(value, nextDuration));
  }

  function changeFormat(nextFormat: OutputFormat) {
    setFormat(nextFormat);
    setBitrate(getOutputFormat(nextFormat).defaultBitrate);
  }

  async function renderAudio(purpose: RenderPurpose) {
    if (!file || status !== "ready") {
      return;
    }
    const validationError = validateAudioSettings(settings);
    if (validationError) {
      setError(validationError);
      return;
    }

    setRenderPurpose(purpose);
    setStatus("processing");
    setError(null);
    setResult(null);
    setProgress(2);
    try {
      const converted = await convertAudio(file, settings, setProgress);
      setResult(converted);
      setStatus("ready");
      setRenderPurpose(null);
      if (purpose === "save") {
        downloadBlob(converted.blob, converted.fileName);
      }
    } catch {
      setStatus("ready");
      setProgress(0);
      setRenderPurpose(null);
      setError(
        purpose === "preview"
          ? "Die Effekt-Vorschau konnte nicht erstellt werden. Prüfe die Einstellungen oder versuche es mit einer aktuellen Browser-Version."
          : "Das Audio konnte nicht gespeichert werden. Prüfe die Einstellungen oder versuche es erneut.",
      );
    }
  }

  async function handleSave() {
    if (status !== "ready") {
      return;
    }
    if (result) {
      downloadBlob(result.blob, result.fileName);
      return;
    }
    await renderAudio("save");
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#" aria-label="Musiceditor Startseite">
            <span className="brand-icon">
              <AudioLines size={23} />
            </span>
            <span>musiceditor</span>
          </a>
          <div className="header-actions">
            <UpdateControl />
            <span className="privacy-badge">
              <ShieldCheck size={15} />
              100 % lokal im Browser
            </span>
          </div>
        </div>
      </header>

      <main className={`main-content${file ? " has-file" : ""}`}>
        <section className="hero">
          <div className="eyebrow">
            <Sparkles size={14} />
            DEIN AUDIO. DEIN WORKFLOW.
          </div>
          <h1>
            Schneiden. Anpassen.
            <span>Konvertieren.</span>
          </h1>
          <p>
            Dein schneller Audio-Editor für den Browser – ohne Upload,
            ohne Registrierung, ohne Umwege.
          </p>
        </section>

        {!file ? (
          <section className="upload-section" aria-label="Audiodatei laden">
            <UploadZone onFile={openFile} />
            {error && (
              <div className="message error-message" role="alert">
                <AlertCircle size={19} />
                <span>{error}</span>
              </div>
            )}
            <div className="feature-row">
              <div>
                <ShieldCheck size={18} />
                <span>
                  <strong>Privat by Design</strong>
                  Dateien verlassen dein Gerät nicht
                </span>
              </div>
              <div>
                <SlidersHorizontal size={18} />
                <span>
                  <strong>Fünf Formate</strong>
                  MP3, WAV, FLAC, OGG und M4A
                </span>
              </div>
              <div>
                <Scissors size={18} />
                <span>
                  <strong>Präzise Bearbeitung</strong>
                  Trim, Volume und Fades
                </span>
              </div>
            </div>
          </section>
        ) : (
          <section className="editor" aria-label="Audio-Editor">
            <div className="file-bar">
              <span className="file-icon">
                <FileAudio size={23} />
              </span>
              <div className="file-details">
                <strong title={file.name}>{file.name}</strong>
                <span>
                  {formatBytes(file.size)}
                  <i />
                  <Clock3 size={13} />
                  {status === "analyzing"
                    ? "Wird analysiert …"
                    : formatTime(duration)}
                </span>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={resetFile}
                disabled={isBusy}
                aria-label="Datei entfernen"
                title="Datei entfernen"
              >
                <X size={20} />
              </button>
            </div>

            {status === "analyzing" && (
              <div className="message info-message" role="status">
                <LoaderCircle className="spin" size={19} />
                <span>
                  Audio-Engine wird geladen und die Datei wird analysiert …
                </span>
              </div>
            )}

            {error && (
              <div className="message error-message" role="alert">
                <AlertCircle size={19} />
                <span>{error}</span>
              </div>
            )}

            <Waveform
              file={file}
              duration={duration}
              start={start}
              end={end}
              disabled={status !== "ready" || duration <= 0}
              onSelectionChange={changeSelection}
            />

            {previewUrl && (
              <div className="preview-row">
                <span>Original-Vorschau</span>
                <audio controls preload="metadata" src={previewUrl}>
                  Dein Browser unterstützt keine Audio-Wiedergabe.
                </audio>
              </div>
            )}

            <div className="controls-grid">
              <section className="control-panel edit-panel">
                <div className="panel-heading">
                  <span className="step-number">01</span>
                  <div>
                    <h2>Schneiden & anpassen</h2>
                    <p>Bearbeite den ausgewählten Ausschnitt.</p>
                  </div>
                  <Scissors size={20} />
                </div>

                <fieldset disabled={status !== "ready" || duration <= 0}>
                  <div className="field-group">
                    <label>Ausschnitt</label>
                    <div className="field-grid">
                      <label className="input-field">
                        <span>Start (Sekunden)</span>
                        <input
                          type="number"
                          min="0"
                          max={Math.max(0, end - step)}
                          step={step}
                          value={Number(start.toFixed(2))}
                          onChange={(event) =>
                            changeSelection(
                              clamp(
                                event.target.valueAsNumber,
                                0,
                                Math.max(0, end - step),
                              ),
                              end,
                            )
                          }
                        />
                      </label>
                      <label className="input-field">
                        <span>Ende (Sekunden)</span>
                        <input
                          type="number"
                          min={start + step}
                          max={duration}
                          step={step}
                          value={Number(end.toFixed(2))}
                          onChange={(event) =>
                            changeSelection(
                              start,
                              clamp(
                                event.target.valueAsNumber,
                                start + step,
                                duration,
                              ),
                            )
                          }
                        />
                      </label>
                    </div>
                    <div className="field-hint">
                      Ausgewählte Länge: <strong>{formatTime(selectionDuration)}</strong>
                    </div>
                  </div>

                  <div className="field-group volume-group">
                    <div className="label-row">
                      <label htmlFor="volume">
                        <Volume2 size={16} /> Lautstärke
                      </label>
                      <output htmlFor="volume">{volume} %</output>
                    </div>
                    <input
                      id="volume"
                      type="range"
                      min="0"
                      max="200"
                      step="1"
                      value={volume}
                      onChange={(event) => setVolume(event.target.valueAsNumber)}
                    />
                    <div className="range-labels">
                      <span>0 %</span>
                      <span>100 %</span>
                      <span>200 %</span>
                    </div>
                  </div>

                  <div className="field-group volume-group">
                    <div className="label-row">
                      <label htmlFor="noise-reduction">
                        Rauschunterdrückung
                      </label>
                      <output htmlFor="noise-reduction">
                        {noiseReduction === 0
                          ? "Aus"
                          : `${noiseReduction} / 20`}
                      </output>
                    </div>
                    <input
                      id="noise-reduction"
                      type="range"
                      min="0"
                      max="20"
                      step="1"
                      value={noiseReduction}
                      onChange={(event) =>
                        setNoiseReduction(event.target.valueAsNumber)
                      }
                    />
                    <div className="range-labels">
                      <span>Aus</span>
                      <span>Sanft</span>
                      <span>Stark</span>
                    </div>
                    <div className="field-hint">
                      Gegen gleichmäßiges Hintergrundrauschen. Langsam steigern.
                    </div>
                  </div>

                  <div className="field-group volume-group">
                    <div className="label-row">
                      <label htmlFor="declip">Übersteuerung reduzieren</label>
                      <output htmlFor="declip">
                        {declip === 0 ? "Aus" : `${declip} / 20`}
                      </output>
                    </div>
                    <input
                      id="declip"
                      type="range"
                      min="0"
                      max="20"
                      step="1"
                      value={declip}
                      onChange={(event) => setDeclip(event.target.valueAsNumber)}
                    />
                    <div className="range-labels">
                      <span>Aus</span>
                      <span>Sanft</span>
                      <span>Stark</span>
                    </div>
                    <div className="field-hint">
                      Versucht, vorhandene Übersteuerung zu korrigieren. Bei
                      starker Verzerrung langsam steigern.
                    </div>
                  </div>

                  <div className="field-group">
                    <label>Fade-Effekte</label>
                    <div className="field-grid">
                      <label className="input-field">
                        <span>Fade-in (Sekunden)</span>
                        <input
                          type="number"
                          min="0"
                          max={selectionDuration}
                          step={step}
                          value={Number(fadeIn.toFixed(2))}
                          onChange={(event) =>
                            setFadeIn(
                              clamp(
                                event.target.valueAsNumber,
                                0,
                                selectionDuration,
                              ),
                            )
                          }
                        />
                      </label>
                      <label className="input-field">
                        <span>Fade-out (Sekunden)</span>
                        <input
                          type="number"
                          min="0"
                          max={selectionDuration}
                          step={step}
                          value={Number(fadeOut.toFixed(2))}
                          onChange={(event) =>
                            setFadeOut(
                              clamp(
                                event.target.valueAsNumber,
                                0,
                                selectionDuration,
                              ),
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                </fieldset>
              </section>

              <section className="control-panel export-panel">
                <div className="panel-heading">
                  <span className="step-number">02</span>
                  <div>
                    <h2>Exportieren</h2>
                    <p>Wähle dein Zielformat.</p>
                  </div>
                  <SlidersHorizontal size={20} />
                </div>

                <fieldset disabled={isBusy || duration <= 0}>
                  <div className="field-group">
                    <label>Ausgabeformat</label>
                    <div className="format-grid">
                      {OUTPUT_FORMATS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`format-button${format === item.id ? " is-active" : ""}`}
                          onClick={() => changeFormat(item.id)}
                          aria-pressed={format === item.id}
                        >
                          <strong>{item.label}</strong>
                          <span>{item.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedFormat.bitrates.length > 0 && (
                    <label className="input-field bitrate-field">
                      <span>Audio-Bitrate</span>
                      <select
                        value={bitrate}
                        onChange={(event) =>
                          setBitrate(Number(event.target.value))
                        }
                      >
                        {selectedFormat.bitrates.map((value) => (
                          <option key={value} value={value}>
                            {value} kbit/s
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="export-summary">
                    <div>
                      <span>Dateiname</span>
                      <strong title={file.name}>
                        {file.name.replace(/\.[^.]+$/, "")}.{format}
                      </strong>
                    </div>
                    <div>
                      <span>Länge</span>
                      <strong>{formatTime(selectionDuration)}</strong>
                    </div>
                    <div>
                      <span>Qualität</span>
                      <strong>
                        {selectedFormat.bitrates.length > 0
                          ? `${bitrate} kbit/s`
                          : selectedFormat.description}
                      </strong>
                    </div>
                  </div>

                  {settingsError && (
                    <p className="settings-error">{settingsError}</p>
                  )}

                  <div className="export-actions">
                    <button
                      type="button"
                      className="secondary-button preview-button"
                      onClick={() => void renderAudio("preview")}
                      disabled={
                        status !== "ready" ||
                        duration <= 0 ||
                        !!settingsError ||
                        !!result
                      }
                    >
                      {status === "processing" &&
                      renderPurpose === "preview" ? (
                        <LoaderCircle className="spin" size={19} />
                      ) : (
                        <AudioLines size={19} />
                      )}
                      {status === "processing" &&
                      renderPurpose === "preview"
                        ? "Vorschau wird erstellt …"
                        : result
                          ? "Vorschau bereit"
                          : "Effekt-Vorschau"}
                    </button>

                    <button
                      type="button"
                      className="primary-button convert-button"
                      onClick={() => void handleSave()}
                      disabled={
                        status !== "ready" || duration <= 0 || !!settingsError
                      }
                    >
                      {status === "processing" && renderPurpose === "save" ? (
                        <LoaderCircle className="spin" size={19} />
                      ) : (
                        <Download size={19} />
                      )}
                      {status === "processing" && renderPurpose === "save"
                        ? "Wird gespeichert …"
                        : "Audio speichern"}
                    </button>
                  </div>

                  <div className="field-hint export-hint">
                    {result
                      ? "Vorschau und Speichern verwenden dasselbe Audio – kein erneutes Rendern."
                      : "Bei der ersten Vorschau oder beim Speichern wird das Audio einmal gerendert."}
                  </div>

                  {status === "processing" && (
                    <div className="progress-group" role="status">
                      <div
                        className="progress-track"
                        role="progressbar"
                        aria-label="Audio-Verarbeitung"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(progress)}
                      >
                        <span style={{ width: `${progress}%` }} />
                      </div>
                      <span>{Math.round(progress)} %</span>
                    </div>
                  )}

                  {result && resultUrl && (
                    <div className="result-card" role="status">
                      <div className="result-summary">
                        <CheckCircle2 size={23} />
                        <div>
                          <strong>Dein bearbeitetes Audio ist bereit</strong>
                          <span>
                            {result.fileName} · {formatBytes(result.blob.size)}
                          </span>
                        </div>
                      </div>
                      <audio
                        className="result-audio"
                        controls
                        preload="metadata"
                        src={resultUrl}
                        aria-label="Effekt-Vorschau"
                      >
                        Dein Browser unterstützt keine Audio-Wiedergabe.
                      </audio>
                    </div>
                  )}
                </fieldset>
              </section>
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span>
            <ShieldCheck size={15} /> Keine Cloud. Keine Uploads. Nur dein Browser.
          </span>
          <span>Powered by FFmpeg & WebAssembly</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
