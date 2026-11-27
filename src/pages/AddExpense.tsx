import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
  addExpense,
  updateExpense,
} from "../features/expenses/expenseSlice";
import type {
  Expense,
  ExpenseCategory,
  ExpenseShare,
  ExpenseSplit,
} from "../features/expenses/types";
import {
  validateExpense,
  type ExpenseFormData,
  type ValidationErrors,
} from "../utils/validation";

type SplitMode = ExpenseSplit["type"];

const categories: ExpenseCategory[] = [
  "Food",
  "Travel",
  "Stay",
  "Activities",
  "Other",
];

function getToday(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function toPaise(value: string): number {
  if (!/^-?\d+(\.\d{1,2})?$/.test(value)) {
    return Number.NaN;
  }

  return Math.round(Number(value) * 100);
}

function getInitialPercentages(
  expense: Expense | undefined,
): Record<string, string> {
  if (!expense || expense.amountPaise <= 0) {
    return {};
  }

  if (expense.split.type === "percent") {
    return Object.fromEntries(
      Object.entries(expense.split.shares).map(([memberId, percentage]) => [
        memberId,
        String(percentage),
      ]),
    );
  }

  if (expense.split.type === "equal") {
    return {};
  }

  const result: Record<string, string> = {};
  let total = 0;

  const shares = Object.entries(expense.split.shares);

  shares.forEach(([memberId, amountPaise], index) => {
    if (index === shares.length - 1) {
      result[memberId] = (100 - total).toFixed(2);
    } else {
      const percentage = Number(
        ((amountPaise / expense.amountPaise) * 100).toFixed(2),
      );

      result[memberId] = percentage.toFixed(2);
      total += percentage;
    }
  });

  return result;
}

function getInitialExactShares(
  expense: Expense | undefined,
): Record<string, string> {
  if (!expense || expense.split.type !== "exact") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(expense.split.shares).map(([memberId, amountPaise]) => [
      memberId,
      (amountPaise / 100).toFixed(2),
    ]),
  );
}

function getInitialSelectedMembers(
  expense: Expense | undefined,
): string[] {
  if (!expense) {
    return [];
  }

  if (expense.split.type === "equal") {
    return expense.split.memberIds;
  }

  return Object.keys(expense.split.shares);
}

function AddExpense() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const locationState = location.state;

  const editingExpense =
    locationState !== null &&
    typeof locationState === "object" &&
    "expense" in locationState
      ? (locationState.expense as Expense)
      : undefined;

  const activeTrip = useAppSelector((state) =>
    state.expenses.trips.find(
      (trip) => trip.id === state.expenses.activeTripId,
    ),
  );

  const members = activeTrip?.members ?? [];

  const [description, setDescription] = useState(
    () => editingExpense?.description ?? "",
  );

  const [amount, setAmount] = useState(
    () =>
      editingExpense
        ? (editingExpense.amountPaise / 100).toFixed(2)
        : "",
  );

  const [paidBy, setPaidBy] = useState(
    () => editingExpense?.paidBy ?? "",
  );

  const [date, setDate] = useState(
    () => editingExpense?.date ?? getToday(),
  );

  const [category, setCategory] = useState<ExpenseCategory | "">(
    () => editingExpense?.category ?? "",
  );

  const [splitMode, setSplitMode] = useState<SplitMode>(
    () => editingExpense?.split.type ?? "equal",
  );

  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(
    () => getInitialSelectedMembers(editingExpense),
  );

  const [exactShares, setExactShares] = useState<Record<string, string>>(
    () => getInitialExactShares(editingExpense),
  );

  const [percentages, setPercentages] = useState<Record<string, string>>(
    () => getInitialPercentages(editingExpense),
  );

  const [errors, setErrors] = useState<ValidationErrors>({});

  const amountPaise = toPaise(amount);

  const shares: ExpenseShare[] = selectedMemberIds.map((memberId) => ({
    memberId,
    amountPaise: toPaise(exactShares[memberId] ?? ""),
  }));

  const percentageValues: Record<string, number> = {};

  for (const memberId of selectedMemberIds) {
    const value = percentages[memberId] ?? "";

    percentageValues[memberId] =
      value.trim() === "" ? Number.NaN : Number(value);
  }

  function toggleMember(memberId: string) {
    setSelectedMemberIds((current) =>
      current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId],
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData: ExpenseFormData = {
      description,
      amountPaise,
      paidBy,
      date,
      category,
      splitMode,
      selectedMemberIds,
      shares,
      percentages: percentageValues,
    };

    const validationErrors = validateExpense(formData, members);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const validCategory = categories.find(
      (item) => item === category,
    );

    if (!validCategory) {
      return;
    }

    let finalSplit: ExpenseSplit;

    if (splitMode === "equal") {
      finalSplit = {
        type: "equal",
        memberIds: selectedMemberIds,
      };
    } else if (splitMode === "exact") {
      finalSplit = {
        type: "exact",
        shares: Object.fromEntries(
          shares.map((share) => [share.memberId, share.amountPaise]),
        ),
      };
    } else {
      finalSplit = {
        type: "percent",
        shares: Object.fromEntries(
          selectedMemberIds.map((memberId) => [
            memberId,
            percentageValues[memberId],
          ]),
        ),
      };
    }

    const expenseToSave: Expense = {
      id: editingExpense?.id ?? crypto.randomUUID(),
      description: description.trim(),
      amountPaise,
      paidBy,
      date,
      category: validCategory,
      split: finalSplit,
    };

    if (editingExpense) {
      dispatch(updateExpense(expenseToSave));
    } else {
      dispatch(addExpense(expenseToSave));
    }

    navigate("/");
  }

  if (!activeTrip) {
    return (
      <section className="add-expense-page">
        <h1>No Trip Selected</h1>
        <p>Please select a trip before adding an expense.</p>
        <button type="button" onClick={() => navigate("/trips")}>
          Go to My Trips
        </button>
      </section>
    );
  }

  if (members.length === 0) {
    return (
      <section className="add-expense-page">
        <h1>No Members Added</h1>
        <p>
          Add members to {activeTrip.name} before recording expenses.
        </p>
        <button type="button" onClick={() => navigate("/trips")}>
          Go to My Trips
        </button>
      </section>
    );
  }

  return (
    <section className="add-expense-page">
      <div className="page-heading">
        <h1>{editingExpense ? "Edit Expense" : "Add New Expense"}</h1>
        <p>
          {editingExpense
            ? "Update the details of your expense."
            : `Record a new expense for your ${activeTrip.name}.`}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="description">Description</label>
          <input
            id="description"
            type="text"
            maxLength={60}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="e.g. Dinner at beach shack"
            aria-invalid={Boolean(errors.description)}
          />
          {errors.description && (
            <p className="error">{errors.description}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="amount">Amount (₹)</label>
          <input
            id="amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="e.g. 1500.00"
            aria-invalid={Boolean(errors.amount)}
          />
          {errors.amount && <p className="error">{errors.amount}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="paidBy">Paid By</label>
          <select
            id="paidBy"
            value={paidBy}
            onChange={(event) => setPaidBy(event.target.value)}
            aria-invalid={Boolean(errors.paidBy)}
          >
            <option value="">Select member</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          {errors.paidBy && <p className="error">{errors.paidBy}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            max={getToday()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={Boolean(errors.date)}
          />
          {errors.date && <p className="error">{errors.date}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            value={category}
            onChange={(event) => {
              const selectedCategory = categories.find(
                (item) => item === event.target.value,
              );

              setCategory(selectedCategory ?? "");
            }}
            aria-invalid={Boolean(errors.category)}
          >
            <option value="">Select category</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.category && <p className="error">{errors.category}</p>}
        </div>

        <fieldset className="form-group">
          <legend>Split Between</legend>

          {members.map((member) => (
            <label key={member.id} className="member-option">
              <input
                type="checkbox"
                checked={selectedMemberIds.includes(member.id)}
                onChange={() => toggleMember(member.id)}
              />
              {member.name}
            </label>
          ))}

          {errors.members && <p className="error">{errors.members}</p>}
        </fieldset>

        <div className="form-group">
          <label htmlFor="splitMode">Split Method</label>
          <select
            id="splitMode"
            value={splitMode}
            onChange={(event) => {
              const selectedMode = event.target.value;

              if (
                selectedMode === "equal" ||
                selectedMode === "exact" ||
                selectedMode === "percent"
              ) {
                setSplitMode(selectedMode);
              }
            }}
          >
            <option value="equal">Equally</option>
            <option value="exact">Exact Amounts</option>
            <option value="percent">Percentage</option>
          </select>
        </div>

        {splitMode === "exact" &&
          selectedMemberIds.map((memberId) => {
            const member = members.find((item) => item.id === memberId);

            return (
              <div className="form-group" key={memberId}>
                <label htmlFor={`share-${memberId}`}>
                  {member?.name}'s Share (₹)
                </label>
                <input
                  id={`share-${memberId}`}
                  type="text"
                  inputMode="decimal"
                  value={exactShares[memberId] ?? ""}
                  onChange={(event) =>
                    setExactShares((current) => ({
                      ...current,
                      [memberId]: event.target.value,
                    }))
                  }
                  placeholder="0.00"
                />
              </div>
            );
          })}

        {splitMode === "percent" &&
          selectedMemberIds.map((memberId) => {
            const member = members.find((item) => item.id === memberId);

            return (
              <div className="form-group" key={memberId}>
                <label htmlFor={`percent-${memberId}`}>
                  {member?.name}'s Percentage (%)
                </label>
                <input
                  id={`percent-${memberId}`}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={percentages[memberId] ?? ""}
                  onChange={(event) =>
                    setPercentages((current) => ({
                      ...current,
                      [memberId]: event.target.value,
                    }))
                  }
                  placeholder="e.g. 50"
                />
              </div>
            );
          })}

        {errors.shares && <p className="error">{errors.shares}</p>}

        <div className="form-actions">
          <button type="submit" className="save-button">
            {editingExpense ? "Update Expense" : "Save Expense"}
          </button>

          <button
            type="button"
            className="cancel-button"
            onClick={() => navigate("/")}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

export default AddExpense;