
import { describe, expect, it } from "vitest";
import { validateExpense } from "./validation";
import type { ExpenseFormData } from "./validation";
import type { Member } from "../features/expenses/types";

const members: Member[] = [
  { id: "m1", name: "Aarav" },
  { id: "m2", name: "Diya" },
];

const validForm: ExpenseFormData = {
  description: "Lunch",
  amountPaise: 10000,
  paidBy: "m1",
  date: "2026-11-20",
  category: "Food",
  splitMode: "equal",
  selectedMemberIds: ["m1", "m2"],
  shares: [],
  percentages: {},
};

describe("validateExpense", () => {
  it("accepts valid expense details", () => {
    expect(validateExpense(validForm, members)).toEqual({});
  });

  it("requires a description", () => {
    const form = { ...validForm, description: "   " };

    expect(validateExpense(form, members).description).toBe(
      "Description is required.",
    );
  });

  it("rejects descriptions longer than 60 characters", () => {
    const form = { ...validForm, description: "A".repeat(61) };

    expect(validateExpense(form, members).description).toBe(
      "Description must be 60 characters or less.",
    );
  });

  it("rejects zero and negative amounts", () => {
    const zeroForm = { ...validForm, amountPaise: 0 };
    const negativeForm = { ...validForm, amountPaise: -100 };

    expect(validateExpense(zeroForm, members).amount).toBe(
      "Amount must be more than ₹0.",
    );

    expect(validateExpense(negativeForm, members).amount).toBe(
      "Amount must be more than ₹0.",
    );
  });

  it("requires at least one selected member", () => {
    const form = { ...validForm, selectedMemberIds: [] };

    expect(validateExpense(form, members).members).toBe(
      "Select at least one valid member.",
    );
  });

  it("checks whether exact shares equal the expense amount", () => {
    const form: ExpenseFormData = {
      ...validForm,
      splitMode: "exact",
      shares: [
        { memberId: "m1", amountPaise: 4000 },
        { memberId: "m2", amountPaise: 4000 },
      ],
    };

    expect(validateExpense(form, members).shares).toBe(
      "₹20.00 left to split.",
    );
  });

  it("checks whether percentages add up to 100", () => {
    const form: ExpenseFormData = {
      ...validForm,
      splitMode: "percent",
      percentages: {
        m1: 40,
        m2: 40,
      },
    };

    expect(validateExpense(form, members).shares).toBe(
      "Percentages must add up to 100%. Currently: 80.00%.",
    );
  });

  it("rejects future dates", () => {
    const form = { ...validForm, date: "2099-01-01" };

    expect(validateExpense(form, members).date).toBe(
      "Date cannot be in the future.",
    );
  });
});
