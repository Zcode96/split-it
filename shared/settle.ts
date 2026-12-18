/**
 * Pure functions for splitting expenses. All money is handled in integer cents,
 * so there are no floating-point rounding errors (0.1 + 0.2 !== 0.3).
 */

export interface Expense {
  id: string;
  description: string;
  amountCents: number;
  paidBy: string;
  splitAmong: string[];
  createdAt: string;
}

export interface Transfer {
  from: string;
  to: string;
  amountCents: number;
}

/** Converts a user-entered amount like "12.5" or 12.5 into cents (1250). */
export function toCents(amount: number | string): number {
  const value = typeof amount === "string" ? Number(amount.trim()) : amount;
  if (!Number.isFinite(value)) throw new Error("Amount must be a number");
  return Math.round(value * 100);
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/**
 * Splits `amountCents` across `people` as evenly as possible. Leftover cents go
 * to the first people in the list, so the shares always add up exactly.
 * splitEvenly(1000, ["a","b","c"]) -> { a: 334, b: 333, c: 333 }
 */
export function splitEvenly(amountCents: number, people: string[]): Record<string, number> {
  if (people.length === 0) throw new Error("Split needs at least one person");
  const base = Math.floor(amountCents / people.length);
  let remainder = amountCents - base * people.length;
  const shares: Record<string, number> = {};
  for (const p of people) {
    shares[p] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder--;
  }
  return shares;
}

/**
 * Net balance per member: positive means the group owes them money,
 * negative means they owe the group. Balances always sum to zero.
 */
export function computeBalances(members: string[], expenses: Expense[]): Record<string, number> {
  const balances: Record<string, number> = Object.fromEntries(members.map((m) => [m, 0]));
  for (const e of expenses) {
    balances[e.paidBy] += e.amountCents;
    for (const [person, share] of Object.entries(splitEvenly(e.amountCents, e.splitAmong))) {
      balances[person] -= share;
    }
  }
  return balances;
}

/**
 * Turns balances into a short list of payments. Greedy approach: repeatedly
 * match the person who owes the most with the person owed the most. This needs
 * at most (n - 1) payments for n people.
 */
export function settleUp(balances: Record<string, number>): Transfer[] {
  const debtors = Object.entries(balances)
    .filter(([, b]) => b < 0)
    .map(([name, b]) => ({ name, amount: -b }));
  const creditors = Object.entries(balances)
    .filter(([, b]) => b > 0)
    .map(([name, b]) => ({ name, amount: b }));

  const transfers: Transfer[] = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);
    const d = debtors[0];
    const c = creditors[0];
    const pay = Math.min(d.amount, c.amount);
    transfers.push({ from: d.name, to: c.name, amountCents: pay });
    d.amount -= pay;
    c.amount -= pay;
    if (d.amount === 0) debtors.shift();
    if (c.amount === 0) creditors.shift();
  }
  return transfers;
}
