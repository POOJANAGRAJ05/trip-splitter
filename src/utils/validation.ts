
import type {
  ExpenseCategory,
  ExpenseShare,
  Member,
  SplitMode,
} from "../features/expenses/types";

export type ExpenseFormData = {
  description: string;
  amountPaise: number;
  paidBy: string;
  date: string;
  category: ExpenseCategory | "";
  splitMode: SplitMode;
  selectedMemberIds: string[];
  shares: ExpenseShare[];
  percentages: Record<string, number>;
};

export type ValidationErrors = Partial<
  Record<
    | "description"
    | "amount"
    | "paidBy"
    | "date"
    | "category"
    | "members"
    | "shares",
    string
  >
>;

export function validateExpense(
  form: ExpenseFormData,
  members: Member[],
): ValidationErrors {
  const errors: ValidationErrors = {};

  // Description validation
  if (!form.description.trim()) {
    errors.description = "Description is required.";
  } else if (form.description.trim().length > 60) {
    errors.description = "Description must be 60 characters or less.";
  }

  // Amount validation
  if (!Number.isSafeInteger(form.amountPaise)) {
    errors.amount = "Enter a valid amount.";
  } else if (form.amountPaise < 0) {
    errors.amount = "Amount must be more than ₹0.";
  } else if (form.amountPaise === 0) {
    errors.amount = "Amount must be more than ₹0.";
  } else if (form.amountPaise > 100000000) {
    errors.amount = "Amount cannot exceed ₹10,00,000.";
  }

  // Payer validation
  if (!members.some((member) => member.id === form.paidBy)) {
    errors.paidBy = "Please select who paid.";
  }

  // Date validation
  if (!form.date) {
    errors.date = "Date is required.";
  } else {
    const selectedDate = new Date(`${form.date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate > today
    ) {
      errors.date = "Date cannot be in the future.";
    }
  }

  // Category validation
  const validCategories: ExpenseCategory[] = [
    "Food",
    "Travel",
    "Stay",
    "Activities",
    "Other",
  ];

  if (!validCategories.includes(form.category as ExpenseCategory)) {
    errors.category = "Please select a category.";
  }

  // Selected member validation
  const selectedMembersAreValid =
    form.selectedMemberIds.length > 0 &&
    new Set(form.selectedMemberIds).size ===
      form.selectedMemberIds.length &&
    form.selectedMemberIds.every((id) =>
      members.some((member) => member.id === id),
    );

  if (!selectedMembersAreValid) {
    errors.members = "Select at least one valid member.";
  } else if (form.splitMode === "exact") {
    const shareIds = form.shares.map((share) => share.memberId);
    const sharesAreValid =
      form.shares.length === form.selectedMemberIds.length &&
      new Set(shareIds).size === shareIds.length &&
      form.selectedMemberIds.every((id) =>
        form.shares.some((share) => share.memberId === id),
      ) &&
      form.shares.every(
        (share) =>
          Number.isSafeInteger(share.amountPaise) &&
          share.amountPaise >= 0,
      );

    const sharesTotal = form.shares.reduce(
      (total, share) => total + share.amountPaise,
      0,
    );

    if (!sharesAreValid) {
      errors.shares = "Enter a valid non-negative share for each member.";
    } else if (sharesTotal !== form.amountPaise) {
      const difference = form.amountPaise - sharesTotal;

      errors.shares =
        difference > 0
          ? `₹${(difference / 100).toFixed(2)} left to split.`
          : `Shares exceed the total by ₹${(Math.abs(difference) / 100).toFixed(2)}.`;
    }
  } else if (form.splitMode === "percent") {
    const percentageValues = form.selectedMemberIds.map(
      (id) => form.percentages[id],
    );

    const percentagesAreValid = percentageValues.every(
      (value) =>
        Number.isFinite(value) &&
        value >= 0 &&
        value <= 100 &&
        Number.isInteger(value * 100),
    );

    if (!percentagesAreValid) {
      errors.shares = "Each percentage must be between 0 and 100 with at most 2 decimals.";
    } else {
      const totalPercentage = percentageValues.reduce(
        (total, value) => total + value,
        0,
      );

      if (Math.round(totalPercentage * 100) !== 10000) {
        errors.shares = `Percentages must add up to 100%. Currently: ${totalPercentage.toFixed(2)}%.`;
      }
    }
  }

  return errors;
}
