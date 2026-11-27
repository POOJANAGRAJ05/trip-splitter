# Trip Splitter

A simple expense-sharing application built using React, TypeScript, Redux Toolkit, and Vite. It helps a group track shared expenses and calculate who owes money and who should receive money.

## Features

- Add and delete trip expenses.
- Record who paid for each expense.
- Split expenses equally, using exact amounts, or by percentages.
- Validate expense details and split amounts.
- View total expenses and individual member balances.
- Filter expenses by category.
- Store data in browser localStorage.
- Responsive interface for desktop and mobile.

## Tech Stack

- React + TypeScript
- Vite
- Redux Toolkit
- React Router
- CSS
- Vitest and React Testing Library

## Getting Started

1. Clone or download the project.
2. Open the project folder in the terminal.
3. Install dependencies:

   `npm install`

4. Start the development server:

   `npm run dev`

5. Open the local URL shown in the terminal.

## Available Scripts

- `npm run dev` – Start the development server.
- `npm run build` – Create a production build.
- `npm run typecheck` – Check TypeScript errors.
- `npm run lint` – Run ESLint.
- `npm run test` – Run unit tests.

## Key Decisions

1. All monetary calculations use integer paise to avoid floating-point precision issues.
2. When an equal split has leftover paise, the first selected member receives the extra paisa.
3. Redux Toolkit manages application state, while localStorage preserves expenses across browser refreshes.

## Future Improvements

- Allow users to add and remove group members.
- Add expense editing.
- Add settlement tracking.
- Support exporting expense reports.

## AI Usage

AI assistance was used for guidance during development, debugging, test creation, and documentation. The implementation and final decisions were reviewed and tested during development.