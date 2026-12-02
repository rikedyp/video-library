// Only the matching items move, and only among their own positions.

import { describe, expect, it, vi } from "vitest";
import { reverseMatching } from "../../src/lib/utils/reverseMatching";

const isUpper = (s: string) => /^[A-Z]$/.test(s);

describe("reverseMatching", () => {
  it("reverses the matches and leaves the rest in place", () => {
    expect(reverseMatching([..."aBcDeFg"], isUpper).join("")).toBe("aFcDeBg");
  });

  it.each([
    ["", ""],
    ["abc", "abc"],
    ["aBc", "aBc"],
    ["AB", "BA"],
    ["ABC", "CBA"],
    ["xAyBz", "xByAz"],
  ])("turns %j into %j", (input, expected) => {
    expect(reverseMatching([...input], isUpper).join("")).toBe(expected);
  });

  it("works in place and returns the same array", () => {
    const arr = [..."AbC"];

    expect(reverseMatching(arr, isUpper)).toBe(arr);
    expect(arr.join("")).toBe("CbA");
  });

  it("tests each item at most once", () => {
    const input = [..."aBcdefghiJkLmnopQ"];
    const matches = vi.fn(isUpper);

    reverseMatching(input, matches);

    expect(matches.mock.calls.length).toBeLessThanOrEqual(input.length);
  });
});
