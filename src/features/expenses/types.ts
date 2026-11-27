
export type Member = {
  id: string;
  name: string;
};

export type ExpenseCategory =
  | "Food"
  | "Travel"
  | "Stay"
  | "Activities"
  | "Other";

// Defines the three supported ways to split an expense.
export type ExpenseSplit =
  | {
      type: "equal";
      memberIds: string[];
    }
  | {
      type: "exact";
      shares: Record<string, number>;
    }
  | {
      type: "percent";
      shares: Record<string, number>;
    };

// Represents an individual member's calculated share in paise.
export type ExpenseShare = {
  memberId: string;
  amountPaise: number;
};

// Represents an expense.
export type Expense = {
  id: string;
  description: string;
  amountPaise: number;
  paidBy: string;
  date: string;
  category: ExpenseCategory;
  split: ExpenseSplit;
};

// Records a payment made between two trip members.
export type Settlement = {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  amountPaise: number;
  date: string;
};

// A trip contains its own members, expenses and settlements.
export type Trip = {
  id: string;
  name: string;
  destination: string;
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
};

// Overall application data.
export type TripState = {
  trips: Trip[];
  activeTripId: string | null;
};
