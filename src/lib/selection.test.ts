import { describe, expect, it } from "vitest";
import { normalizeSelection, timeFromPointer } from "./selection";

describe("timeFromPointer", () => {
  it("maps pointer positions to the audio timeline and clamps them", () => {
    expect(timeFromPointer(150, 100, 200, 60)).toBe(15);
    expect(timeFromPointer(50, 100, 200, 60)).toBe(0);
    expect(timeFromPointer(400, 100, 200, 60)).toBe(60);
    expect(timeFromPointer(150, 100, 0, 60)).toBe(0);
  });
});

describe("normalizeSelection", () => {
  it("sorts forward and reverse drag selections", () => {
    expect(normalizeSelection(10, 30, 60)).toEqual({ start: 10, end: 30 });
    expect(normalizeSelection(30, 10, 60)).toEqual({ start: 10, end: 30 });
  });

  it("keeps a minimum selection at the timeline boundaries", () => {
    expect(normalizeSelection(0, 0, 60)).toEqual({ start: 0, end: 0.01 });
    expect(normalizeSelection(60, 60, 60)).toEqual({
      start: 59.99,
      end: 60,
    });
  });

  it("keeps the minimum duration just before the end", () => {
    const selection = normalizeSelection(59.995, 59.995, 60);
    expect(selection.end).toBe(60);
    expect(selection.end - selection.start).toBeCloseTo(0.01);
  });

  it("clamps selections to the available duration", () => {
    expect(normalizeSelection(-10, 100, 60)).toEqual({ start: 0, end: 60 });
  });
});
