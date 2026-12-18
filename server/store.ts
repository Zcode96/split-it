import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Expense } from "../shared/settle.js";

export interface Group {
  id: string;
  name: string;
  members: string[];
  expenses: Expense[];
  createdAt: string;
}

/**
 * A tiny JSON-file store. Good enough for a demo; swapping in MongoDB or
 * Postgres would only mean rewriting this one class.
 * Pass no file path to keep everything in memory (used by the tests).
 */
export class Store {
  private groups: Group[] = [];

  constructor(private file?: string) {
    if (file) {
      try {
        this.groups = JSON.parse(readFileSync(file, "utf8"));
      } catch {
        this.groups = [];
      }
    }
  }

  private save() {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    // Write to a temp file then rename, so a crash mid-write can't corrupt the data.
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.groups, null, 2));
    renameSync(tmp, this.file);
  }

  listGroups(): Group[] {
    return this.groups;
  }

  getGroup(id: string): Group | undefined {
    return this.groups.find((g) => g.id === id);
  }

  createGroup(name: string, members: string[]): Group {
    const group: Group = { id: randomUUID(), name, members, expenses: [], createdAt: new Date().toISOString() };
    this.groups.push(group);
    this.save();
    return group;
  }

  addExpense(group: Group, data: Omit<Expense, "id" | "createdAt">): Expense {
    const expense: Expense = { ...data, id: randomUUID(), createdAt: new Date().toISOString() };
    group.expenses.push(expense);
    this.save();
    return expense;
  }

  deleteExpense(group: Group, expenseId: string): boolean {
    const before = group.expenses.length;
    group.expenses = group.expenses.filter((e) => e.id !== expenseId);
    if (group.expenses.length === before) return false;
    this.save();
    return true;
  }
}
