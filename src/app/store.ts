
import { configureStore } from "@reduxjs/toolkit";
import expenseReducer from "../features/expenses/expenseSlice";
import type {
  TripState,
  Member,
  Expense,
} from "../features/expenses/types";

const STORAGE_KEY = "trip-splitter-data";

// Load saved data from localStorage.
function loadSavedData(): TripState | undefined {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (!savedData) {
      return undefined;
    }

    const parsed: unknown = JSON.parse(savedData);

    if (typeof parsed !== "object" || parsed === null) {
      return undefined;
    }

    // Load the current multi-trip format.
    if (
      "trips" in parsed &&
      "activeTripId" in parsed &&
      Array.isArray(parsed.trips)
    ) {
      const savedState = parsed as TripState;

      return {
        ...savedState,
        trips: savedState.trips.map((trip) => ({
          ...trip,
          settlements: trip.settlements ?? [],
        })),
      };
    }

    // Convert old data into the new Goa trip format.
    if (
      "members" in parsed &&
      "expenses" in parsed &&
      Array.isArray(parsed.members) &&
      Array.isArray(parsed.expenses)
    ) {
      return {
        trips: [
          {
            id: "trip-1",
            name: "Goa Trip",
            destination: "Goa",
            members: parsed.members as Member[],
            expenses: parsed.expenses as Expense[],
            settlements: [],
          },
        ],
        activeTripId: "trip-1",
      };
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
