import type { Expense, Transfer } from "../../shared/settle";

export interface GroupSummary {
  id: string;
  name: string;
  members: string[];
}

export interface GroupDetail extends GroupSummary {
  expenses: Expense[];
  totalCents: number;
  balances: Record<string, number>;
  settlements: Transfer[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  listGroups: () => request<GroupSummary[]>("/api/groups"),
  getGroup: (id: string) => request<GroupDetail>(`/api/groups/${id}`),
  createGroup: (name: string, members: string[]) =>
    request<GroupDetail>("/api/groups", { method: "POST", body: JSON.stringify({ name, members }) }),
  addExpense: (id: string, body: { description: string; amount: string; paidBy: string; splitAmong: string[] }) =>
    request<GroupDetail>(`/api/groups/${id}/expenses`, { method: "POST", body: JSON.stringify(body) }),
  deleteExpense: (id: string, expenseId: string) =>
    request<GroupDetail>(`/api/groups/${id}/expenses/${expenseId}`, { method: "DELETE" }),
};
