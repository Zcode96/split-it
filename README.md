# split-it

A full-stack expense splitter. Create a group, log who paid for what, and the app works out each person's balance and the shortest list of payments that settles everyone up.

Built with React and TypeScript on the frontend and an Express API on the backend.

## Features

- Create groups with 2 or more members
- Add expenses, choose who paid and which members share the cost
- Live balances: who is owed money and who owes
- "Settle up" list: the fewest payments needed to clear all balances (at most n − 1 payments for n people)
- Delete expenses and watch balances update
- Data persists to a JSON file on the server

## How it works

The splitting logic lives in `shared/settle.ts` and is shared by the server and the client.

- **Money in integer cents.** Amounts like `19.99` become `1999`, so there are no floating-point errors (in JavaScript `0.1 + 0.2` is not `0.3`).
- **Even splits that always add up.** 10.00 split three ways gives 3.34, 3.33 and 3.33. The leftover cent goes to the first person, so shares always equal the total.
- **Greedy settle-up.** Balances are split into people who owe and people who are owed. The algorithm repeatedly matches the largest debtor with the largest creditor, and each payment clears at least one person.

## Tech stack

React 18, TypeScript, Vite, Node.js, Express 4, Vitest, Supertest.

## Project structure

```
client/      React app (Vite)
server/      Express API and JSON-file store
shared/      Splitting and settle-up logic used by both
test/        Unit tests for the logic, integration tests for the API
```

## How to run

```bash
npm install
npm run dev
```

This starts the API on http://localhost:3001 and the React app on http://localhost:5173 (Vite forwards `/api` calls to the API).

Production-style run (one server serves the API and the built React app):

```bash
npm run build
npm start          # http://localhost:3001
```

Run the tests:

```bash
npm test
```

## API

| Method | Path | Body |
| --- | --- | --- |
| GET | `/api/groups` | |
| POST | `/api/groups` | `{ "name", "members": ["A", "B"] }` |
| GET | `/api/groups/:id` | returns expenses, balances and settlements |
| POST | `/api/groups/:id/expenses` | `{ "description", "amount", "paidBy", "splitAmong"? }` (empty `splitAmong` means everyone) |
| DELETE | `/api/groups/:id/expenses/:expenseId` | |

## Screenshots

_Add screenshots of the group list and a group's settle-up view here._

## Possible next steps

- User accounts so each person sees only their groups
- Uneven splits (by percentage or exact amounts)
- Swap the JSON store for MongoDB (only `server/store.ts` would change)

## License

MIT
