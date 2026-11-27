# Trip Splitter

A responsive expense-sharing application built with React, TypeScript, Redux Toolkit, and Vite. It helps groups manage shared trip expenses, calculate balances, and settle payments.

## Features

- Create and manage trips and trip members.
- Add, edit, and delete expenses.
- Split expenses equally, by exact amounts, or by percentages.
- Validate expense details and split amounts.
- View member balances and settlement summaries.
- Filter expenses by category.
- Track settlements and payment history.
- Persist application data using browser localStorage.
- Responsive interface for desktop and mobile.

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

   `npm install`

4. Start the development server:

   `npm run dev`

5. Open the local URL displayed in the terminal.

## Available Scripts

- `npm run dev` – Start the development server.
- `npm run build` – Create a production build.
- `npm run typecheck` – Check TypeScript errors.
- `npm run lint` – Run ESLint.
- `npm run test` – Run tests.

## Key Decisions

1. **Integer paise:** All monetary calculations use integer paise instead of floating-point rupees to avoid rounding errors.
2. **Equal split remainder:** Any leftover paise goes to the first selected member, ensuring the shares always add up to the original expense.
3. **State and persistence:** Redux Toolkit manages application state, while localStorage keeps trip data available after a page refresh without requiring a backend.

## Known Limitations

- Data is stored locally in the browser and is not synchronized between devices.
- There is no user authentication or backend database.

## Future Improvements

With another day, I would add expense export (CSV or PDF), improve integration testing for the expense form and settlement flows, and strengthen validation and recovery for stored data.

## AI Usage

AI tools were used for development guidance, debugging, test-writing assistance, and documentation. I reviewed and tested the implementation and made the final decisions about the application.