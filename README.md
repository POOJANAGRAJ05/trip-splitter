
# Trip Splitter

A responsive expense-sharing application built with React, TypeScript, Redux Toolkit, and Vite. It helps groups manage shared trip expenses, calculate balances, and settle payments fairly.

## Features

- Create and manage trips and trip members.
- Add, edit, and delete expenses.
- Split expenses equally, by exact amounts, or by percentages.
- Validate expense details and split amounts.
- View member balances and settlement summaries.
- Filter expenses by category.
- Track settlements and payment history.
- Persist application data using browser localStorage.
- Responsive interface for desktop and mobile devices.

## Tech Stack

- React, TypeScript, and Vite
- Redux Toolkit
- React Router
- CSS
- Vitest and React Testing Library

## Getting Started

1. Clone or download the repository.
2. Open the project folder in a terminal.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL displayed in the terminal.

## Available Scripts

- `npm run dev` – Start the development server.
- `npm run build` – Create a production build.
- `npm run typecheck` – Check TypeScript errors.
- `npm run lint` – Run ESLint.
- `npm run test` – Run the test suite.

## Key Decisions

1. **Integer paise:** All monetary calculations use integer paise instead of floating-point rupees to avoid rounding errors and ensure accurate calculations.
2. **Equal split remainder:** Any leftover paise are assigned to the first selected member, ensuring that all shares add up exactly to the original expense amount.
3. **State and persistence:** Redux Toolkit manages application state, while localStorage stores trip data in the browser so expenses and settlements remain available after refreshing, without requiring a backend.

## Known Limitations

- Data is stored locally in the browser and is not synchronized between devices.
- There is no user authentication or backend database.

## Future Improvements

With another day, I would add expense export in CSV or PDF format, improve integration testing for expense and settlement flows, and further strengthen validation and recovery for stored data.

## AI Usage

AI tools were used for development guidance, debugging, test-writing assistance, and documentation. I reviewed and tested the implementation and made the final development decisions.
