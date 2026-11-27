
import { configureStore } from "@reduxjs/toolkit";
import expenseReducer from "../features/expenses/expenseSlice";
import type {
  TripState,
  Member,
  Expense,
  ExpenseSplit,
  Settlement,
  Trip,
  ExpenseCategory,
} from "../features/expenses/types";

const STORAGE_KEY = "trip-splitter-data";

const categories: ExpenseCategory[] = [
  "Food",
  "Travel",
  "Stay",
  "Activities",
  "Other",
];

// Check whether a value is a plain object.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function isMember(value: unknown): value is Member {
  return (
    isRecord(value) &&
    isValidId(value.id) &&
    typeof value.name === "string" &&
    value.name.trim().length > 0
  );
}

function isMemberArray(value: unknown): value is Member[] {
  return (
    Array.isArray(value) &&
    value.every(isMember) &&
    new Set(value.map((member) => member.id)).size === value.length
  );
}

function isValidShares(value: unknown): value is Record<string, number> {
  return (
    isRecord(value) &&
    Object.entries(value).every(
      ([memberId, amount]) =>
        isValidId(memberId) &&
        typeof amount === "number" &&
        Number.isFinite(amount),
    )
  );
}

// Allow tiny floating-point differences when checking decimal percentages.
function isValidPercentage(percent: number): boolean {
  const scaledPercent = percent * 100;

  return (
    percent >= 0 &&
    percent <= 100 &&
    Math.abs(scaledPercent - Math.round(scaledPercent)) < 0.000001
  );
}

function isExpenseSplit(value: unknown): value is ExpenseSplit {
  if (!isRecord(value)) {
    return false;
  }

  if (value.type === "equal") {
    return (
      Array.isArray(value.memberIds) &&
      value.memberIds.length > 0 &&
      value.memberIds.every(isValidId) &&
      new Set(value.memberIds).size === value.memberIds.length
    );
  }

  if (value.type === "exact") {
    return (
      isValidShares(value.shares) &&
      Object.values(value.shares).every(
        (amount) => Number.isSafeInteger(amount) && amount >= 0,
      )
    );
  }

  if (value.type === "percent") {
    if (!isValidShares(value.shares)) {
      return false;
    }

    const percentages = Object.values(value.shares);

    return (
      percentages.every(isValidPercentage) &&
      percentages.reduce(
        (sum, percent) => sum + Math.round(percent * 100),
        0,
      ) === 10000
    );
  }

  return false;
}

function isExpense(value: unknown): value is Expense {
  if (
    !isRecord(value) ||
    !isValidId(value.id) ||
    typeof value.description !== "string" ||
    value.description.trim().length === 0 ||
    value.description.length > 60 ||
    !Number.isSafeInteger(value.amountPaise) ||
    typeof value.amountPaise !== "number" ||
    value.amountPaise <= 0 ||
    !isValidId(value.paidBy) ||
    !isValidDate(value.date) ||
    typeof value.category !== "string" ||
    !categories.includes(value.category as ExpenseCategory) ||
    !isExpenseSplit(value.split)
  ) {
    return false;
  }

  if (value.split.type === "exact") {
    return (
      Object.values(value.split.shares).reduce(
        (sum, amount) => sum + amount,
        0,
      ) === value.amountPaise
    );
  }

  return true;
}

function isExpenseArray(value: unknown): value is Expense[] {
  return (
    Array.isArray(value) &&
    value.every(isExpense) &&
    new Set(value.map((expense) => expense.id)).size === value.length
  );
}

function isSettlement(value: unknown): value is Settlement {
  return (
    isRecord(value) &&
    isValidId(value.id) &&
    isValidId(value.fromMemberId) &&
    isValidId(value.toMemberId) &&
    value.fromMemberId !== value.toMemberId &&
    Number.isSafeInteger(value.amountPaise) &&
    typeof value.amountPaise === "number" &&
    value.amountPaise > 0 &&
    isValidDate(value.date)
  );
}

function isTrip(value: unknown): value is Trip {
  if (
    !isRecord(value) ||
    !isValidId(value.id) ||
    typeof value.name !== "string" ||
    value.name.trim().length === 0 ||
    typeof value.destination !== "string" ||
    !isMemberArray(value.members) ||
    !isExpenseArray(value.expenses) ||
    !Array.isArray(value.settlements) ||
    !value.settlements.every(isSettlement) ||
    new Set(value.settlements.map((item) => item.id)).size !==
      value.settlements.length
  ) {
    return false;
  }

  const memberIds = new Set(value.members.map((member) => member.id));

  return (
    value.expenses.every(
      (expense) =>
        memberIds.has(expense.paidBy) &&
        (expense.split.type === "equal"
          ? expense.split.memberIds.every((id) => memberIds.has(id))
          : Object.keys(expense.split.shares).every((id) =>
              memberIds.has(id),
            )),
    ) &&
    value.settlements.every(
      (settlement) =>
        memberIds.has(settlement.fromMemberId) &&
        memberIds.has(settlement.toMemberId),
    )
  );
}

function isTripState(value: unknown): value is TripState {
  if (
    !isRecord(value) ||
    !Array.isArray(value.trips) ||
    !value.trips.every(isTrip) ||
    new Set(value.trips.map((trip) => trip.id)).size !== value.trips.length ||
    (value.activeTripId !== null && !isValidId(value.activeTripId))
  ) {
    return false;
  }

  return (
    value.activeTripId === null ||
    value.trips.some((trip) => trip.id === value.activeTripId)
  );
}

// Load saved data from localStorage.
function loadSavedData(): TripState | undefined {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (!savedData) {
      return undefined;
    }

    const parsed: unknown = JSON.parse(savedData);

    if (!isRecord(parsed)) {
      return undefined;
    }

    // Load the current multi-trip format.
    if ("trips" in parsed && "activeTripId" in parsed) {
      const normalizedTrips = Array.isArray(parsed.trips)
        ? parsed.trips.map((trip) => {
            if (
              isRecord(trip) &&
              (trip.settlements === undefined || trip.settlements === null)
            ) {
              return { ...trip, settlements: [] };
            }

            return trip;
          })
        : parsed.trips;

      const normalizedState: unknown = {
        trips: normalizedTrips,
        activeTripId: parsed.activeTripId,
      };

      return isTripState(normalizedState) ? normalizedState : undefined;
    }

    // Convert old sample data into the new Goa trip format.
    if (
      "members" in parsed &&
      "expenses" in parsed &&
      isMemberArray(parsed.members) &&
      isExpenseArray(parsed.expenses)
    ) {
      const oldTrip: Trip = {
        id: "trip-1",
        name: "Goa Trip",
        destination: "Goa",
        members: parsed.members,
        expenses: parsed.expenses,
        settlements: [],
      };

      const convertedState: TripState = {
        trips: [oldTrip],
        activeTripId: "trip-1",
      };

      return isTripState(convertedState) ? convertedState : undefined;
    }

    return undefined;
  } catch {
    return undefined;
  }
}

// Create the Redux store.
export const store = configureStore({
  reducer: {
    expenses: expenseReducer,
  },
  preloadedState: (() => {
    const savedData = loadSavedData();
    return savedData ? { expenses: savedData } : undefined;
  })(),
});

// Save updated data whenever Redux state changes.
store.subscribe(() => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(store.getState().expenses),
    );
  } catch {
    // The app can continue working if browser storage is unavailable.
  }
});

// Export types.
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
