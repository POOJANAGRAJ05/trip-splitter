
import { describe, expect, it } from "vitest";
import type { Expense, Member } from "../features/expenses/types";
import { calculateBalances } from "./balance";

describe("calculateBalances", () => {
  const members: Member[] = [
    { id: "m1", name: "Aarav" },
    { id: "m2", name: "Diya" },
    { id: "m3", name: "Kabir" },
  ];

  it("calculates balances for an equal split", () => {
    const expenses: Expense[] = [
      {
        id: "e1",
        description: "Dinner",
        amountPaise: 30000,
        paidBy: "m1",
        date: "2026-03-12",
        category: "Food",
        split: {
          type: "equal",
          memberIds: ["m1", "m2", "m3"],
        },
      },
    ];

    const balances = calculateBalances(expenses, members);

    expect(balances).toEqual({
      m1: 20000,
      m2: -10000,
      m3: -10000,
    });

    expect(
      Object.values(balances).reduce((total, value) => total + value, 0),
    ).toBe(0);
  });
});
