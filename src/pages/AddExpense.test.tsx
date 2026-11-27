
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import {
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import AddExpense from "./AddExpense";
import expenseReducer from "../features/expenses/expenseSlice";

function renderAddExpense() {
  const testStore = configureStore({
    reducer: {
      expenses: expenseReducer,
    },
  });

  const activeTrip = testStore
    .getState()
    .expenses.trips.find(
      (trip) =>
        trip.id === testStore.getState().expenses.activeTripId,
    );

  if (!activeTrip || activeTrip.members.length === 0) {
    throw new Error("Test trip must contain at least one member.");
  }

  render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={["/expenses/new"]}>
        <Routes>
          <Route path="/expenses/new" element={<AddExpense />} />
          <Route
            path="/"
            element={<div>Expenses page</div>}
          />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );

  return { testStore, activeTrip };
}

describe("Add Expense form", () => {
  it("shows validation errors when submitted with empty fields", async () => {
    const user = userEvent.setup();
    const { testStore, activeTrip } = renderAddExpense();

    const initialExpenseCount = activeTrip.expenses.length;

    await user.click(
      screen.getByRole("button", { name: /save expense/i }),
    );

    expect(
      screen.getByText("Description is required."),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Enter a valid amount."),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Please select who paid."),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Please select a category."),
    ).toBeInTheDocument();

    expect(
      screen.getByText("Select at least one valid member."),
    ).toBeInTheDocument();

    const updatedTrip = testStore
      .getState()
      .expenses.trips.find((trip) => trip.id === activeTrip.id);

    expect(updatedTrip?.expenses).toHaveLength(initialExpenseCount);
  });

  it("saves a valid expense and navigates to the expenses page", async () => {
    const user = userEvent.setup();
    const { testStore, activeTrip } = renderAddExpense();

    const initialExpenseCount = activeTrip.expenses.length;
    const member = activeTrip.members[0];

    await user.type(
      screen.getByLabelText(/description/i),
      "Beach dinner",
    );

    await user.type(
      screen.getByLabelText(/amount/i),
      "100.00",
    );

    await user.selectOptions(
      screen.getByLabelText(/paid by/i),
      member.id,
    );

    await user.selectOptions(
      screen.getByLabelText(/category/i),
      "Food",
    );

    await user.click(
      screen.getByLabelText(member.name),
    );

    await user.click(
      screen.getByRole("button", { name: /save expense/i }),
    );

    expect(
      screen.getByText("Expenses page"),
    ).toBeInTheDocument();

    const updatedTrip = testStore
      .getState()
      .expenses.trips.find((trip) => trip.id === activeTrip.id);

    expect(updatedTrip?.expenses).toHaveLength(
      initialExpenseCount + 1,
    );

    const savedExpense = updatedTrip?.expenses.at(-1);

    expect(savedExpense?.description).toBe("Beach dinner");
    expect(savedExpense?.amountPaise).toBe(10000);
    expect(savedExpense?.paidBy).toBe(member.id);
    expect(savedExpense?.category).toBe("Food");
    expect(savedExpense?.split.type).toBe("equal");
  });
});
