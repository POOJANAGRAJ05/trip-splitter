
import type { Expense, Member } from "../features/expenses/types";

export function calculateBalances(
  expenses: Expense[],
  members: Member[],
): Record<string, number> {
  const balances: Record<string, number> = {};

  // Initialize every member's balance to zero.
  for (const member of members) {
    balances[member.id] = 0;
  }

  // Calculate each expense's effect on the balances.
  for (const expense of expenses) {
    if (balances[expense.paidBy] !== undefined) {
      balances[expense.paidBy] += expense.amountPaise;
    }

    for (const share of expense.shares) {
      if (balances[share.memberId] !== undefined) {
        balances[share.memberId] -= share.amountPaise;
      }
    }
  }

  return balances;
}
