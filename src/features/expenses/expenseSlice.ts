
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
     Expense,
     Member,
     Settlement,
     Trip,
     TripState,
} from "./types";
import sampleData from "../../data/sample-data.json";

// The sample JSON must follow the Expense and Member types.
// This assertion is used because imported JSON does not automatically
// enforce our application's TypeScript types.
const initialData: {
     members: Member[];
     expenses: Expense[];
} = sampleData as {
     members: Member[];
     expenses: Expense[];
};

// Keep the existing Goa trip and its expenses.
const initialState: TripState = {
     trips: [
          {
               id: "trip-1",
               name: "Goa Trip",
               destination: "Goa",
               members: initialData.members,
               expenses: initialData.expenses,
               settlements: [],
          },
     ],
     activeTripId: "trip-1",
};

const expenseSlice = createSlice({
     name: "expenses",
     initialState,
     reducers: {
          createTrip(
               state,
               action: PayloadAction<{
                    id: string;
                    name: string;
                    destination: string;
               }>,
          ) {
               const newTrip: Trip = {
                    ...action.payload,
                    members: [],
                    expenses: [],
                    settlements: [],
               };

               state.trips.push(newTrip);
               state.activeTripId = newTrip.id;
          },

          setActiveTrip(state, action: PayloadAction<string>) {
               state.activeTripId = action.payload;
          },

          addMember(state, action: PayloadAction<Member>) {
               const trip = state.trips.find(
                    (trip) => trip.id === state.activeTripId,
               );

               if (trip) {
                    trip.members.push(action.payload);
               }
          },

          addExpense(state, action: PayloadAction<Expense>) {
               const trip = state.trips.find(
                    (trip) => trip.id === state.activeTripId,
               );

               if (trip) {
                    trip.expenses.push(action.payload);
               }
          },

          // Update an existing expense.
          updateExpense(state, action: PayloadAction<Expense>) {
               const trip = state.trips.find(
                    (trip) => trip.id === state.activeTripId,
               );

               if (trip) {
                    const index = trip.expenses.findIndex(
                         (expense) => expense.id === action.payload.id,
                    );

                    if (index !== -1) {
                         trip.expenses[index] = action.payload;

                         // Clear old settlements because expense amounts have changed.
                         trip.settlements = [];
                    }
               }
          },

          deleteExpense(state, action: PayloadAction<string>) {
               const trip = state.trips.find(
                    (trip) => trip.id === state.activeTripId,
               );

               if (trip) {
                    trip.expenses = trip.expenses.filter(
                         (expense) => expense.id !== action.payload,
                    );
               }
          },

          // Record a completed payment between two members.
          markSettlement(state, action: PayloadAction<Settlement>) {
               const trip = state.trips.find(
                    (trip) => trip.id === state.activeTripId,
               );

               if (trip) {
                    trip.settlements.push(action.payload);
               }
          },
     },
});

export const {
     createTrip,
     setActiveTrip,
     addMember,
     addExpense,
     updateExpense,
     deleteExpense,
     markSettlement,
} = expenseSlice.actions;

export default expenseSlice.reducer;
