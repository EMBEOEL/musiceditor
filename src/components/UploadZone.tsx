import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { ACCEPT_ATTRIBUTE } from "../lib/audio";

interface UploadZoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export function UploadZone({ onFile, disabled = false }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (!disabled && file) {
      onFile(file);
    }
  }

  return (
    <div className="upload-wrapper">
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            onFile(file);
          }
          event.target.value = "";
        }}
      />
      <button
        type="button"
        className={`upload-zone${isDragging ? " is-dragging" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        disabled={disabled}
      >
        <span className="upload-icon">
          <Upload size={28} strokeWidth={1.8} />
        </span>
        <span className="upload-title">Audiodatei hier ablegen</span>
        <span className="upload-subtitle">
          oder <strong>Datei auswählen</strong> – maximal 250 MB
        </span>
        <span className="upload-formats">
          MP3 · WAV · FLAC · OGG · M4A · AAC · OPUS · WMA · AIFF
        </span>
      </button>
    </div>
  );
}
