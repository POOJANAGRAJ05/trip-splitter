
import { describe, expect, it } from "vitest";
import { calculateBalances } from "./balance";
import type { Expense, Member } from "../features/expenses/types";

const members: Member[] = [
  { id: "m1", name: "Aarav" },
  { id: "m2", name: "Diya" },
];

const expenses: Expense[] = [
  {
    id: "e1",
    description: "Lunch",
    amountPaise: 10000,
    paidBy: "m1",
    date: "2026-11-27",
    category: "Food",
    splitMode: "equal",
    shares: [
      { memberId: "m1", amountPaise: 5000 },
      { memberId: "m2", amountPaise: 5000 },
    ],
  },
];

describe("calculateBalances", () => {
  it("calculates who should receive and who should pay", () => {
    const result = calculateBalances(expenses, members);

    expect(result).toEqual({
      m1: 5000,
      m2: -5000,
    });
  });

  it("ensures all member balances add up to zero", () => {
    const result = calculateBalances(expenses, members);

    const total = Object.values(result).reduce(
      (sum, balance) => sum + balance,
      0,
    );

    expect(total).toBe(0);
  });
});
