import { AudioWaveform } from "lucide-react";
import { useEffect, useState } from "react";
import { formatTime } from "../lib/audio";

interface WaveformProps {
  file: File;
  duration: number;
  start: number;
  end: number;
}

const BAR_COUNT = 112;

export function Waveform({ file, duration, start, end }: WaveformProps) {
  const [peaks, setPeaks] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let context: AudioContext | null = null;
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

  return (
    <div className="waveform-panel">
      <div className="waveform-heading">
        <span>Wellenform</span>
        <span>
          Auswahl {formatTime(start)} – {formatTime(end)}
        </span>
      </div>
      {peaks.length > 0 ? (
        <div className="waveform" aria-label="Wellenform und aktuelle Trimmauswahl">
          {peaks.map((peak, index) => {
            const time = (index / peaks.length) * duration;
            const isSelected = time >= start && time <= end;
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
