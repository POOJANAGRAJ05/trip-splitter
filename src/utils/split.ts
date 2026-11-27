
import type { ExpenseShare } from "../features/expenses/types";

export function splitEqually(
  amountPaise: number,
  memberIds: string[],
): ExpenseShare[] {
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 0) {
    throw new Error("Amount must be a non-negative integer in paise.");
  }

  if (memberIds.length === 0) {
    throw new Error("At least one member is required.");
  }

  if (new Set(memberIds).size !== memberIds.length) {
    throw new Error("Duplicate members are not allowed.");
  }

  const baseShare = Math.floor(amountPaise / memberIds.length);
  const remainder = amountPaise % memberIds.length;

  return memberIds.map((memberId, index) => ({
    memberId,
    amountPaise: baseShare + (index === 0 ? remainder : 0),
  }));
}
