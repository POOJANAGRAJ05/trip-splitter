
import type { Expense, Member, ExpenseShare } from "../features/expenses/types";

function calculateExpenseShares(expense: Expense): ExpenseShare[] {
  const { split, amountPaise } = expense;

  // Equal split: give any remaining paise to the first selected member.
  if (split.type === "equal") {
    if (split.memberIds.length === 0) {
      return [];
    }

    const baseShare = Math.floor(amountPaise / split.memberIds.length);
    const remainder = amountPaise % split.memberIds.length;

    return split.memberIds.map((memberId, index) => ({
      memberId,
      amountPaise: baseShare + (index === 0 ? remainder : 0),
    }));
  }

  // Exact split: shares are already stored in paise.
  if (split.type === "exact") {
    return Object.entries(split.shares).map(([memberId, shareAmount]) => ({
      memberId,
      amountPaise: shareAmount,
    }));
  }

  // Percentage split: calculate shares without losing paise.
  const percentageShares = Object.entries(split.shares).map(
    ([memberId, percentage], index) => {
      const basisPoints = Math.round(percentage * 100);
      const numerator = amountPaise * basisPoints;

      return {
        memberId,
        amountPaise: Math.floor(numerator / 10000),
        remainder: numerator % 10000,
        index,
      };
    },
  );

  const allocatedPaise = percentageShares.reduce(
    (total, share) => total + share.amountPaise,
    0,
  );

  let remainingPaise = amountPaise - allocatedPaise;

  // Give remaining paise to the shares with the largest fractional remainders.
  const priority = [...percentageShares].sort(
    (a, b) => b.remainder - a.remainder || a.index - b.index,
  );

  for (const share of priority) {
    if (remainingPaise <= 0) {
      break;
    }

    share.amountPaise += 1;
    remainingPaise -= 1;
  }

  return percentageShares.map(({ memberId, amountPaise }) => ({
    memberId,
    amountPaise,
  }));
}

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

    const shares = calculateExpenseShares(expense);

    for (const share of shares) {
      if (balances[share.memberId] !== undefined) {
        balances[share.memberId] -= share.amountPaise;
      }
    }
  }

  return balances;
}
