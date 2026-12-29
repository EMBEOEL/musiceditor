import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadBlob } from "./download";

const anchor = {
  href: "",
  download: "",
  click: vi.fn(),
  remove: vi.fn(),
};
const appendChild = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  anchor.href = "";
  anchor.download = "";
  anchor.click.mockClear();
  anchor.remove.mockClear();
  appendChild.mockClear();
  vi.stubGlobal("document", {
    createElement: vi.fn(() => anchor),
    body: { appendChild },
  });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:download");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("downloadBlob", () => {
  it("downloads the rendered blob with its file name and cleans up", () => {
    const blob = new Blob(["audio"], { type: "audio/mpeg" });

    downloadBlob(blob, "song.mp3");

    expect(anchor.href).toBe("blob:download");
    expect(anchor.download).toBe("song.mp3");
    expect(appendChild).toHaveBeenCalledWith(anchor);
    expect(anchor.click).toHaveBeenCalledOnce();
    expect(anchor.remove).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:download");
  });
});
