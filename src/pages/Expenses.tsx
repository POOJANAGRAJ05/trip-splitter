
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
     addMember,
     deleteExpense,
     markSettlement,
     updateExpense,
} from "../features/expenses/expenseSlice";
import { calculateBalances } from "../utils/balance";
import { formatMoney } from "../utils/money";
import type {
     Expense,
     ExpenseCategory,
     ExpenseSplit,
     Settlement,
} from "../features/expenses/types";

type EditSplitMode = ExpenseSplit["type"];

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
     if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) {
          return Number.NaN;
     }

     return Math.round(Number(value) * 100);
}

function Expenses() {
     const dispatch = useAppDispatch();

     const activeTrip = useAppSelector((state) =>
          state.expenses.trips.find(
               (trip) => trip.id === state.expenses.activeTripId,
          ),
     );

     const [selectedCategory, setSelectedCategory] = useState("All");
     const [memberName, setMemberName] = useState("");
     const [memberError, setMemberError] = useState("");

     // Edit expense form state.
     const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
     const [editDescription, setEditDescription] = useState("");
     const [editAmount, setEditAmount] = useState("");
     const [editPaidBy, setEditPaidBy] = useState("");
     const [editDate, setEditDate] = useState("");
     const [editCategory, setEditCategory] = useState<ExpenseCategory>("Food");
     const [editSplitMode, setEditSplitMode] =
          useState<EditSplitMode>("equal");
     const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
     const [exactShares, setExactShares] = useState<Record<string, string>>({});
     const [percentages, setPercentages] = useState<Record<string, string>>({});
     const [editError, setEditError] = useState("");

     if (!activeTrip) {
          return (
               <section className="expenses-page">
                    <h1>No Trip Selected</h1>
                    <p>Please create or select a trip from My Trips.</p>
               </section>
          );
     }

     const { members, expenses } = activeTrip;

     const totalExpenses = expenses
          .filter(
               (expense) =>
                    selectedCategory === "All" ||
                    expense.category === selectedCategory,
          )
          .reduce(
               (total, expense) => total + expense.amountPaise,
               0,
          );

     // Calculate original balances from expenses.
     const balances = calculateBalances(expenses, members);

     // Adjust balances using payments already completed.
     const adjustedBalances: Record<string, number> = {
          ...balances,
     };

     activeTrip.settlements.forEach((payment) => {
          adjustedBalances[payment.fromMemberId] =
               (adjustedBalances[payment.fromMemberId] ?? 0) +
               payment.amountPaise;

          adjustedBalances[payment.toMemberId] =
               (adjustedBalances[payment.toMemberId] ?? 0) -
               payment.amountPaise;
     });

     // Find members who need to pay.
     const debtors = members
          .map((member) => ({
               member,
               remaining: Math.max(0, -(adjustedBalances[member.id] ?? 0)),
          }))
          .filter((person) => person.remaining > 0);

     // Find members who should receive money.
     const creditors = members
          .map((member) => ({
               member,
               remaining: Math.max(0, adjustedBalances[member.id] ?? 0),
          }))
          .filter((person) => person.remaining > 0);

     // Calculate pending settlements.
     const settlements: {
          from: string;
          to: string;
          fromMemberId: string;
          toMemberId: string;
          amountPaise: number;
     }[] = [];

     let debtorIndex = 0;
     let creditorIndex = 0;

     while (
          debtorIndex < debtors.length &&
          creditorIndex < creditors.length
     ) {
          const debtor = debtors[debtorIndex];
          const creditor = creditors[creditorIndex];

          const amount = Math.min(
               debtor.remaining,
               creditor.remaining,
          );

          settlements.push({
               from: debtor.member.name,
               to: creditor.member.name,
               fromMemberId: debtor.member.id,
               toMemberId: creditor.member.id,
               amountPaise: amount,
          });

          debtor.remaining -= amount;
          creditor.remaining -= amount;

          if (debtor.remaining === 0) {
               debtorIndex++;
          }

          if (creditor.remaining === 0) {
               creditorIndex++;
          }
     }

     // Filter and sort expenses.
     const filteredExpenses = expenses
          .filter(
               (expense) =>
                    selectedCategory === "All" ||
                    expense.category === selectedCategory,
          )
          .sort((a, b) => b.date.localeCompare(a.date));

     // Add a new trip member.
     function handleAddMember(event: React.FormEvent<HTMLFormElement>) {
          event.preventDefault();

          const trimmedName = memberName.trim();

          if (!trimmedName) {
               setMemberError("Please enter a member name.");
               return;
          }

          const alreadyExists = members.some(
               (member) =>
                    member.name.toLowerCase() === trimmedName.toLowerCase(),
          );

          if (alreadyExists) {
               setMemberError("This member already exists in this trip.");
               return;
          }

          dispatch(
               addMember({
                    id: crypto.randomUUID(),
                    name: trimmedName,
               }),
          );

          setMemberName("");
          setMemberError("");
     }

     // Open the edit form with the selected expense details.
     function handleEdit(expense: Expense) {
          setEditingExpense(expense);
          setEditDescription(expense.description);
          setEditAmount((expense.amountPaise / 100).toFixed(2));
          setEditPaidBy(expense.paidBy);
          setEditDate(expense.date);
          setEditCategory(expense.category);
          setEditSplitMode(expense.split.type);

          let memberIds: string[];
          const exactValues: Record<string, string> = {};
          const percentageValues: Record<string, string> = {};

          if (expense.split.type === "equal") {
               memberIds = expense.split.memberIds;
          } else if (expense.split.type === "exact") {
               memberIds = Object.keys(expense.split.shares);

               for (const memberId of memberIds) {
                    exactValues[memberId] = (
                         expense.split.shares[memberId] / 100
                    ).toFixed(2);
               }
          } else {
               memberIds = Object.keys(expense.split.shares);

               for (const memberId of memberIds) {
                    percentageValues[memberId] = String(
                         expense.split.shares[memberId],
                    );
               }
          }

          setSelectedMemberIds(memberIds);
          setExactShares(exactValues);
          setPercentages(percentageValues);
          setEditError("");
     }

     // Close the edit form.
     function handleCancelEdit() {
          setEditingExpense(null);
          setEditError("");
     }

     // Select or unselect a member in the edit form.
     function toggleEditMember(memberId: string) {
          setSelectedMemberIds((current) =>
               current.includes(memberId)
                    ? current.filter((id) => id !== memberId)
                    : [...current, memberId],
          );
     }

     // Save the edited expense.
     function handleUpdateExpense(event: React.FormEvent<HTMLFormElement>) {
          event.preventDefault();

          if (!editingExpense) {
               return;
          }

          const amountPaise = toPaise(editAmount);

          if (
               !editDescription.trim() ||
               editDescription.trim().length > 60
          ) {
               setEditError(
                    "Description is required and must be at most 60 characters.",
               );
               return;
          }

          if (
               !Number.isSafeInteger(amountPaise) ||
               amountPaise <= 0 ||
               amountPaise > 100000000
          ) {
               setEditError(
                    "Please enter a valid amount greater than ₹0 and at most ₹10,00,000.",
               );
               return;
          }

          if (!members.some((member) => member.id === editPaidBy)) {
               setEditError("Please select who paid for this expense.");
               return;
          }

          if (!editDate || editDate > getToday()) {
               setEditError("Please select a valid expense date.");
               return;
          }

          if (!categories.includes(editCategory)) {
               setEditError("Please select a valid category.");
               return;
          }

          if (
               selectedMemberIds.length === 0 ||
               new Set(selectedMemberIds).size !== selectedMemberIds.length
          ) {
               setEditError("Please select at least one member for the split.");
               return;
          }

          let finalSplit: ExpenseSplit;

          if (editSplitMode === "equal") {
               finalSplit = {
                    type: "equal",
                    memberIds: selectedMemberIds,
               };
          } else if (editSplitMode === "exact") {
               const exactAmounts: Record<string, number> = {};

               for (const memberId of selectedMemberIds) {
                    const value = exactShares[memberId] ?? "";

                    if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) {
                         setEditError(
                              "Please enter valid amounts for every selected member.",
                         );
                         return;
                    }

                    const sharePaise = toPaise(value);

                    if (!Number.isSafeInteger(sharePaise) || sharePaise < 0) {
                         setEditError("Share amounts cannot be negative.");
                         return;
                    }

                    exactAmounts[memberId] = sharePaise;
               }

               const totalShares = Object.values(exactAmounts).reduce(
                    (total, amount) => total + amount,
                    0,
               );

               if (totalShares !== amountPaise) {
                    setEditError(
                         "The exact shares must add up to the total expense amount.",
                    );
                    return;
               }

               finalSplit = {
                    type: "exact",
                    shares: exactAmounts,
               };
          } else {
               const percentageAmounts: Record<string, number> = {};

               for (const memberId of selectedMemberIds) {
                    const value = percentages[memberId] ?? "";

                    if (
                         !/^\d+(\.\d{1,2})?$/.test(value.trim()) ||
                         !Number.isFinite(Number(value)) ||
                         Number(value) < 0 ||
                         Number(value) > 100
                    ) {
                         setEditError(
                              "Please enter valid percentages between 0 and 100, with at most 2 decimal places.",
                         );
                         return;
                    }

                    percentageAmounts[memberId] = Number(value);
               }

               const totalPercentage = Object.values(
                    percentageAmounts,
               ).reduce((total, percentage) => total + percentage, 0);

               if (Math.abs(totalPercentage - 100) > 0.000001) {
                    setEditError("The percentages must add up to exactly 100%.");
                    return;
               }

               finalSplit = {
                    type: "percent",
                    shares: percentageAmounts,
               };
          }

          const updatedExpense: Expense = {
               ...editingExpense,
               description: editDescription.trim(),
               amountPaise,
               paidBy: editPaidBy,
               date: editDate,
               category: editCategory,
               split: finalSplit,
          };

          dispatch(updateExpense(updatedExpense));

          setEditingExpense(null);
          setEditError("");
     }

     // Delete an expense.
     function handleDelete(expenseId: string) {
          const confirmed = window.confirm(
               "Are you sure you want to delete this expense?",
          );

          if (confirmed) {
               dispatch(deleteExpense(expenseId));
          }
     }

     // Record a completed settlement payment.
     function handleMarkSettled(
          settlement: (typeof settlements)[number],
     ) {
          const payment: Settlement = {
               id: crypto.randomUUID(),
               fromMemberId: settlement.fromMemberId,
               toMemberId: settlement.toMemberId,
               amountPaise: settlement.amountPaise,
               date: getToday(),
          };

          dispatch(markSettlement(payment));
     }

     return (
          <div className="expenses-page">
               <section className="dashboard-header">
                    <div>
                         <h1>{activeTrip.name} Expenses</h1>
                         <p>Manage and track your trip expenses.</p>
                    </div>

                    <div className="total-card">
                         <p>Total Expenses</p>
                         <h2>{formatMoney(totalExpenses)}</h2>
                    </div>
               </section>

               {/* Add Trip Members */}
               <section className="expense-list-section">
                    <h2>Add Trip Members</h2>
                    <p>Add the people participating in this trip.</p>

                    <form onSubmit={handleAddMember} noValidate>
                         <div className="form-group">
                              <label htmlFor="memberName">Member Name</label>
                              <input
                                   id="memberName"
                                   type="text"
                                   value={memberName}
                                   onChange={(event) => {
                                        setMemberName(event.target.value);
                                        setMemberError("");
                                   }}
                                   placeholder="e.g. Aarav"
                                   maxLength={40}
                              />
                         </div>

                         {memberError && <p className="error">{memberError}</p>}

                         <button type="submit" className="save-button">
                              Add Member
                         </button>
                    </form>
               </section>

               {/* Member Balances */}
               <section className="balances-section">
                    <h2>Member Balances</h2>

                    {/* Settlement Summary */}
                    <section className="expense-list-section">
                         <h2>Settlement Summary</h2>
                         <p>
                              See who needs to pay whom to settle the trip expenses.
                         </p>

                         {settlements.length === 0 ? (
                              <p className="empty-state">
                                   No pending settlements. Everyone is settled!
                              </p>
                         ) : (
                              <div className="balance-grid">
                                   {settlements.map((settlement, index) => (
                                        <article className="balance-card" key={index}>
                                             <h3>{settlement.from}</h3>
                                             <p>Needs to pay</p>
                                             <h2>{formatMoney(settlement.amountPaise)}</h2>
                                             <p>
                                                  <span aria-label="to">→</span> {settlement.to}
                                             </p>

                                             <button
                                                  type="button"
                                                  className="save-button"
                                                  onClick={() => handleMarkSettled(settlement)}
                                             >
                                                  Mark as Settled
                                             </button>
                                        </article>
                                   ))}
                              </div>
                         )}
                    </section>

                    {/* Individual Member Balances */}
                    {members.length === 0 ? (
                         <p className="empty-state">
                              No members added yet. Add members to get started.
                         </p>
                    ) : (
                         <div className="balance-grid">
                              {members.map((member) => {
                                   const balance = adjustedBalances[member.id] ?? 0;

                                   return (
                                        <article className="balance-card" key={member.id}>
                                             <h3>{member.name}</h3>
                                             <p
                                                  className={
                                                       balance > 0
                                                            ? "balance-positive"
                                                            : balance < 0
                                                                 ? "balance-negative"
                                                                 : "balance-neutral"
                                                  }
                                             >
                                                  {balance > 0
                                                       ? `Gets back ${formatMoney(balance)}`
                                                       : balance < 0
                                                            ? `Owes ${formatMoney(Math.abs(balance))}`
                                                            : "Settled"}
                                             </p>
                                        </article>
                                   );
                              })}
                         </div>
                    )}
               </section>

               {/* Payment History */}
               <section className="expense-list-section">
                    <h2>Payment History</h2>
                    <p>Payments that have been marked as settled.</p>

                    {activeTrip.settlements.length === 0 ? (
                         <p className="empty-state">No completed payments yet.</p>
                    ) : (
                         <div className="expense-table-wrapper">
                              <table className="expense-table">
                                   <thead>
                                        <tr>
                                             <th>Date</th>
                                             <th>Paid By</th>
                                             <th>Paid To</th>
                                             <th>Amount</th>
                                             <th>Status</th>
                                        </tr>
                                   </thead>

                                   <tbody>
                                        {[...activeTrip.settlements]
                                             .sort((a, b) => b.date.localeCompare(a.date))
                                             .map((payment) => {
                                                  const payer = members.find(
                                                       (member) => member.id === payment.fromMemberId,
                                                  );

                                                  const receiver = members.find(
                                                       (member) => member.id === payment.toMemberId,
                                                  );

                                                  return (
                                                       <tr key={payment.id}>
                                                            <td>{payment.date}</td>
                                                            <td>{payer?.name ?? "Unknown"}</td>
                                                            <td>{receiver?.name ?? "Unknown"}</td>
                                                            <td>{formatMoney(payment.amountPaise)}</td>
                                                            <td>
                                                                 <span className="balance-positive">Settled</span>
                                                            </td>
                                                       </tr>
                                                  );
                                             })}
                                   </tbody>
                              </table>
                         </div>
                    )}
               </section>

               {/* Expense History */}
               <section className="expense-list-section">
                    <div className="section-heading">
                         <div>
                              <h2>Expense History</h2>
                              <p>{filteredExpenses.length} expenses</p>
                         </div>

                         <label>
                              Filter by category
                              <select
                                   value={selectedCategory}
                                   onChange={(event) => setSelectedCategory(event.target.value)}
                              >
                                   <option value="All">All Categories</option>

                                   {categories.map((category) => (
                                        <option key={category} value={category}>
                                             {category}
                                        </option>
                                   ))}
                              </select>
                         </label>
                    </div>

                    {/* Edit Expense Form */}
                    {editingExpense && (
                         <section className="expense-list-section">
                              <h2>Edit Expense</h2>
                              <p>Update the details of this expense.</p>

                              <form onSubmit={handleUpdateExpense} noValidate>
                                   <div className="form-group">
                                        <label htmlFor="editDescription">Description</label>
                                        <input
                                             id="editDescription"
                                             type="text"
                                             maxLength={60}
                                             value={editDescription}
                                             onChange={(event) =>
                                                  setEditDescription(event.target.value)
                                             }
                                             placeholder="e.g. Dinner at beach shack"
                                        />
                                   </div>

                                   <div className="form-group">
                                        <label htmlFor="editAmount">Amount (₹)</label>
                                        <input
                                             id="editAmount"
                                             type="text"
                                             inputMode="decimal"
                                             value={editAmount}
                                             onChange={(event) => setEditAmount(event.target.value)}
                                             placeholder="e.g. 1500.00"
                                        />
                                   </div>

                                   <div className="form-group">
                                        <label htmlFor="editPaidBy">Paid By</label>
                                        <select
                                             id="editPaidBy"
                                             value={editPaidBy}
                                             onChange={(event) => setEditPaidBy(event.target.value)}
                                        >
                                             <option value="">Select member</option>
                                             {members.map((member) => (
                                                  <option key={member.id} value={member.id}>
                                                       {member.name}
                                                  </option>
                                             ))}
                                        </select>
                                   </div>

                                   <div className="form-group">
                                        <label htmlFor="editDate">Date</label>
                                        <input
                                             id="editDate"
                                             type="date"
                                             max={getToday()}
                                             value={editDate}
                                             onChange={(event) => setEditDate(event.target.value)}
                                        />
                                   </div>

                                   <div className="form-group">
                                        <label htmlFor="editCategory">Category</label>
                                        <select
                                             id="editCategory"
                                             value={editCategory}
                                             onChange={(event) => {
                                                  const value = event.target.value;
                                                  if (categories.some((category) => category === value)) {
                                                       setEditCategory(value as ExpenseCategory);
                                                  }
                                             }}
                                        >
                                             {categories.map((category) => (
                                                  <option key={category} value={category}>
                                                       {category}
                                                  </option>
                                             ))}
                                        </select>
                                   </div>

                                   <fieldset className="form-group">
                                        <legend>Split Between</legend>

                                        {members.map((member) => (
                                             <label key={member.id} className="member-option">
                                                  <input
                                                       type="checkbox"
                                                       checked={selectedMemberIds.includes(member.id)}
                                                       onChange={() => toggleEditMember(member.id)}
                                                  />
                                                  {member.name}
                                             </label>
                                        ))}
                                   </fieldset>

                                   <div className="form-group">
                                        <label htmlFor="editSplitMode">Split Method</label>
                                        <select
                                             id="editSplitMode"
                                             value={editSplitMode}
                                             onChange={(event) => {
                                                  const value = event.target.value;
                                                  if (
                                                       value === "equal" ||
                                                       value === "exact" ||
                                                       value === "percent"
                                                  ) {
                                                       setEditSplitMode(value);
                                                  }
                                             }}
                                        >
                                             <option value="equal">Equally</option>
                                             <option value="exact">Exact Amounts</option>
                                             <option value="percent">Percentage</option>
                                        </select>
                                   </div>

                                   {editSplitMode === "exact" &&
                                        selectedMemberIds.map((memberId) => {
                                             const member = members.find(
                                                  (item) => item.id === memberId,
                                             );

                                             return (
                                                  <div className="form-group" key={memberId}>
                                                       <label htmlFor={`edit-share-${memberId}`}>
                                                            {member?.name}'s Share (₹)
                                                       </label>
                                                       <input
                                                            id={`edit-share-${memberId}`}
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

                                   {editSplitMode === "percent" &&
                                        selectedMemberIds.map((memberId) => {
                                             const member = members.find(
                                                  (item) => item.id === memberId,
                                             );

                                             return (
                                                  <div className="form-group" key={memberId}>
                                                       <label htmlFor={`edit-percent-${memberId}`}>
                                                            {member?.name}'s Percentage (%)
                                                       </label>
                                                       <input
                                                            id={`edit-percent-${memberId}`}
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

                                   {editError && <p className="error">{editError}</p>}

                                   <div className="form-actions">
                                        <button type="submit" className="save-button">
                                             Update Expense
                                        </button>

                                        <button
                                             type="button"
                                             className="cancel-button"
                                             onClick={handleCancelEdit}
                                        >
                                             Cancel
                                        </button>
                                   </div>
                              </form>
                         </section>
                    )}

                    {filteredExpenses.length === 0 ? (
                         <p className="empty-state">
                              No expenses found. Add an expense to get started.
                         </p>
                    ) : (
                         <div className="expense-table-wrapper">
                              <table className="expense-table">
                                   <thead>
                                        <tr>
                                             <th>Date</th>
                                             <th>Description</th>
                                             <th>Category</th>
                                             <th>Paid By</th>
                                             <th>Amount</th>
                                             <th>Split</th>
                                             <th>Action</th>
                                        </tr>
                                   </thead>

                                   <tbody>
                                        {filteredExpenses.map((expense) => {
                                             const payer = members.find(
                                                  (member) => member.id === expense.paidBy,
                                             );

                                             return (
                                                  <tr key={expense.id}>
                                                       <td>{expense.date}</td>
                                                       <td>{expense.description}</td>
                                                       <td>{expense.category}</td>
                                                       <td>{payer?.name ?? "Unknown"}</td>
                                                       <td>{formatMoney(expense.amountPaise)}</td>
                                                       <td>
                                                            {expense.split.type === "equal"
                                                                 ? `Equally, ${expense.split.memberIds.length} people`
                                                                 : expense.split.type === "exact"
                                                                      ? "Exact amounts"
                                                                      : "By percentage"}
                                                       </td>
                                                       <td>
                                                            <button
                                                                 type="button"
                                                                 className="save-button"
                                                                 onClick={() => handleEdit(expense)}
                                                                 aria-label={`Edit ${expense.description}`}
                                                            >
                                                                 Edit
                                                            </button>

                                                            <button
                                                                 type="button"
                                                                 className="delete-button"
                                                                 onClick={() => handleDelete(expense.id)}
                                                                 aria-label={`Delete ${expense.description}`}
                                                            >
                                                                 Delete
                                                            </button>
                                                       </td>
                                                  </tr>
                                             );
                                        })}
                                   </tbody>
                              </table>
                         </div>
                    )}
               </section>
          </div>
     );
}

export default Expenses;
