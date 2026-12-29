import { AudioWaveform } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { formatTime } from "../lib/audio";
import { normalizeSelection, timeFromPointer } from "../lib/selection";
import type { AudioSelection } from "../lib/selection";

interface WaveformProps {
  file: File;
  duration: number;
  start: number;
  end: number;
  disabled?: boolean;
  onSelectionChange: (start: number, end: number) => void;
}

const BAR_COUNT = 112;

export function Waveform({
  file,
  duration,
  start,
  end,
  disabled = false,
  onSelectionChange,
}: WaveformProps) {
  const [peaks, setPeaks] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draft, setDraft] = useState<AudioSelection | null>(null);
  const waveformRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    anchor: number;
    clientX: number;
    moved: boolean;
  } | null>(null);
  const displayed = draft ?? { start, end };

  useEffect(() => {
    let cancelled = false;
    let context: AudioContext | null = null;
    drag.current = null;
    setDraft(null);
    setIsLoading(true);
    setPeaks([]);

    async function createPeaks() {
      try {
        if (typeof AudioContext === "undefined") {
          throw new Error("Web Audio wird nicht unterstützt.");
        }
        const audioContext = new AudioContext();
        context = audioContext;
        const buffer = await audioContext.decodeAudioData(
          await file.arrayBuffer(),
        );
        const channel = buffer.getChannelData(0);
        const blockSize = Math.max(1, Math.floor(channel.length / BAR_COUNT));
        const sampleStep = Math.max(1, Math.floor(blockSize / 800));
        const nextPeaks: number[] = [];

        for (let index = 0; index < BAR_COUNT; index += 1) {
          const blockStart = index * blockSize;
          const blockEnd = Math.min(blockStart + blockSize, channel.length);
          let peak = 0;
          for (let sample = blockStart; sample < blockEnd; sample += sampleStep) {
            peak = Math.max(peak, Math.abs(channel[sample]));
          }
          nextPeaks.push(peak);
        }

        const maximum = Math.max(...nextPeaks, 0.001);
        if (!cancelled) {
          setPeaks(nextPeaks.map((peak) => Math.max(8, (peak / maximum) * 100)));
        }
      } catch {
        if (!cancelled) {
          setPeaks([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
        if (context && context.state !== "closed") {
          await context.close().catch(() => undefined);
        }
      }
    }

    void createPeaks();
    return () => {
      cancelled = true;
      if (context && context.state !== "closed") {
        void context.close().catch(() => undefined);
      }
    };
  }, [file]);

  function pointerTime(clientX: number): number {
    const bounds = waveformRef.current?.getBoundingClientRect();
    if (!bounds) {
      return 0;
    }
    return timeFromPointer(clientX, bounds.left, bounds.width, duration);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || duration <= 0) {
      return;
    }
    event.preventDefault();
    drag.current = {
      anchor: pointerTime(event.clientX),
      clientX: event.clientX,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || disabled) {
      return;
    }
    if (!current.moved && Math.abs(event.clientX - current.clientX) < 3) {
      return;
    }
    current.moved = true;
    setDraft(
      normalizeSelection(current.anchor, pointerTime(event.clientX), duration),
    );
  }

  function finishDrag(
    event: ReactPointerEvent<HTMLDivElement>,
    commit: boolean,
  ) {
    const current = drag.current;
    if (!current) {
      return;
    }
    if (commit && current.moved && !disabled) {
      const selection = normalizeSelection(
        current.anchor,
        pointerTime(event.clientX),
        duration,
      );
      onSelectionChange(selection.start, selection.end);
    }
    drag.current = null;
    setDraft(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <div className="waveform-panel">
      <div className="waveform-heading">
        <span>Wellenform · Ziehen zum Auswählen</span>
        <span>
          Auswahl {formatTime(displayed.start)} – {formatTime(displayed.end)}
        </span>
      </div>
      {peaks.length > 0 ? (
        <div
          ref={waveformRef}
          className={`waveform${disabled ? " is-disabled" : ""}`}
          style={{
            gridTemplateColumns: `repeat(${peaks.length}, minmax(0, 1fr))`,
          }}
          role="img"
          aria-label={`Wellenform. Auswahl ${formatTime(displayed.start)} bis ${formatTime(displayed.end)}. Mit der Maus ziehen, um den Ausschnitt zu ändern.`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishDrag(event, true)}
          onPointerCancel={(event) => finishDrag(event, false)}
        >
          {peaks.map((peak, index) => {
            const time = (index / peaks.length) * duration;
            const isSelected =
              time >= displayed.start && time <= displayed.end;
            return (
              <span
                key={index}
                className={isSelected ? "wave-bar is-selected" : "wave-bar"}
                style={{ height: `${peak}%` }}
              />
            );
          })}
        </div>
      ) : (
        <div className="waveform-fallback">
          <AudioWaveform size={32} />
          <span>
            {isLoading
              ? "Wellenform wird erstellt …"
              : "Für dieses Format ist keine Wellenform verfügbar."}
          </span>
        </div>
      )}
      <div className="waveform-times">
        <span>0:00</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}
