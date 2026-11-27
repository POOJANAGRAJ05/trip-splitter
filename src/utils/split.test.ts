
import { describe, expect, it } from "vitest";
import { splitEqually } from "./split";

describe("splitEqually", () => {
  it("splits an amount equally between members", () => {
    const result = splitEqually(30000, ["m1", "m2", "m3"]);

    expect(result.map((share) => share.amountPaise)).toEqual([
      10000,
      10000,
      10000,
    ]);
  });

  it("distributes remaining paise to the first member", () => {
    const result = splitEqually(10000, ["m1", "m2", "m3"]);

    expect(result.map((share) => share.amountPaise)).toEqual([
      3334,
      3333,
      3333,
    ]);
  });

  it("throws an error when no members are selected", () => {
    expect(() => splitEqually(10000, [])).toThrow(
      "At least one member is required.",
    );
  });

  it("throws an error when duplicate members are selected", () => {
    expect(() => splitEqually(10000, ["m1", "m1"])).toThrow(
      "Duplicate members are not allowed.",
    );
  });
});
