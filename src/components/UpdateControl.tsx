import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  APP_VERSION,
  checkForUpdates,
  RELEASES_URL,
} from "../lib/update";
import type { UpdateInfo } from "../lib/update";

type UpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "current"
  | "empty"
  | "error";

export function UpdateControl() {
  const [status, setStatus] = useState<UpdateStatus>("idle");
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const isChecking = status === "checking";
  const buttonLabel = isChecking
    ? "Suche …"
    : status === "available"
      ? "Update verfügbar"
      : status === "error"
        ? "Erneut prüfen"
        : "Update suchen";

  async function handleCheck() {
    setStatus("checking");
    setInfo(null);
    try {
      const result = await checkForUpdates();
      setInfo(result);
      setStatus(
        result.updateAvailable
          ? "available"
          : result.latestVersion === null
            ? "empty"
            : "current",
      );
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="update-control">
      <button
        type="button"
        className={`update-button${status === "available" ? " has-update" : ""}`}
        onClick={handleCheck}
        disabled={isChecking}
        title="Nach neuen Musiceditor-Versionen suchen"
      >
        {isChecking ? (
          <LoaderCircle className="spin" size={15} />
        ) : (
          <RefreshCw size={15} />
        )}
        <span>{buttonLabel}</span>
      </button>

      {status !== "idle" && status !== "checking" && (
        <section
          className={`update-panel update-${status}`}
          role={status === "error" ? "alert" : "status"}
        >
          <button
            type="button"
            className="update-close"
            onClick={() => setStatus("idle")}
            aria-label="Update-Hinweis schließen"
            title="Schließen"
          >
            <X size={15} />
          </button>

          {status === "available" && info ? (
            <>
              <Download className="update-panel-icon" size={22} />
              <div className="update-panel-copy">
                <strong>Version {info.latestVersion} ist verfügbar.</strong>
                <span>Installiert ist Version {APP_VERSION}.</span>
              </div>
              <a
                className="update-panel-link"
                href={info.releaseUrl}
                target="_blank"
                rel="noreferrer"
              >
                Download öffnen <ExternalLink size={14} />
              </a>
            </>
          ) : status === "current" ? (
            <>
              <CheckCircle2 className="update-panel-icon" size={22} />
              <div className="update-panel-copy">
                <strong>Du nutzt die aktuelle Version.</strong>
                <span>Installiert ist Version {APP_VERSION}.</span>
              </div>
            </>
          ) : status === "empty" ? (
            <>
              <Download className="update-panel-icon" size={22} />
              <div className="update-panel-copy">
                <strong>Noch keine Release-Version vorhanden.</strong>
                <span>Installiert ist Version {APP_VERSION}.</span>
              </div>
              <a
                className="update-panel-link"
                href={RELEASES_URL}
                target="_blank"
                rel="noreferrer"
              >
                Releases öffnen <ExternalLink size={14} />
              </a>
            </>
          ) : (
            <>
              <AlertCircle className="update-panel-icon" size={22} />
              <div className="update-panel-copy">
                <strong>Update-Prüfung gerade nicht möglich.</strong>
                <span>Du kannst die Releases auch direkt öffnen.</span>
              </div>
              <a
                className="update-panel-link"
                href={RELEASES_URL}
                target="_blank"
                rel="noreferrer"
              >
                Releases öffnen <ExternalLink size={14} />
              </a>
            </>
          )}
        </section>
      )}
    </div>
  );
}
