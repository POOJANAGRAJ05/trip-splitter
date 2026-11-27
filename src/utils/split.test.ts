
import { describe, expect, it } from "vitest";
import { splitEqually } from "./split";

describe("splitEqually", () => {
  it("splits an amount equally between members", () => {
    const result = splitEqually(9000, ["m1", "m2", "m3"]);

    expect(result.map((share) => share.amountPaise)).toEqual([
      3000, 3000, 3000,
    ]);
  });

  it("assigns the extra paisa to the first selected member", () => {
    const result = splitEqually(10000, ["m1", "m2", "m3"]);

    expect(result.map((share) => share.amountPaise)).toEqual([
      3334, 3333, 3333,
    ]);
  });

  it("does not allow an empty member list", () => {
    expect(() => splitEqually(10000, [])).toThrow(
      "At least one member is required.",
    );
  });
});
