import express, { type NextFunction, type Request, type Response } from "express";
import { computeBalances, settleUp, toCents } from "../shared/settle.js";
import { Store, type Group } from "./store.js";

function bad(res: Response, message: string) {
  return res.status(400).json({ error: message });
}

function summarize(group: Group) {
  const balances = computeBalances(group.members, group.expenses);
  const totalCents = group.expenses.reduce((sum, e) => sum + e.amountCents, 0);
  return { ...group, totalCents, balances, settlements: settleUp(balances) };
}

export function createApp(store: Store) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "50kb" }));

  app.get("/api/groups", (_req, res) => {
    res.json(store.listGroups().map((g) => ({ id: g.id, name: g.name, members: g.members })));
  });

  app.post("/api/groups", (req, res) => {
    const { name, members } = req.body ?? {};
    if (typeof name !== "string" || !name.trim() || name.length > 80) return bad(res, "Group name is required (max 80 characters)");
    if (!Array.isArray(members)) return bad(res, "members must be a list of names");
    const cleaned = [...new Set(members.map((m: unknown) => String(m).trim()).filter(Boolean))];
    if (cleaned.length < 2) return bad(res, "A group needs at least 2 different members");
    if (cleaned.length > 50 || cleaned.some((m) => m.length > 40)) return bad(res, "Too many members or a name is too long");
    res.status(201).json(summarize(store.createGroup(name.trim(), cleaned)));
  });

  app.get("/api/groups/:id", (req, res) => {
    const group = store.getGroup(req.params.id);
    if (!group) return res.status(404).json({ error: "Group not found" });
    res.json(summarize(group));
  });

  app.post("/api/groups/:id/expenses", (req, res) => {
    const group = store.getGroup(req.params.id);
    if (!group) return res.status(404).json({ error: "Group not found" });
    const { description, amount, paidBy, splitAmong } = req.body ?? {};
    if (typeof description !== "string" || !description.trim() || description.length > 120) {
      return bad(res, "Description is required (max 120 characters)");
    }
    let amountCents: number;
    try {
      amountCents = toCents(amount);
    } catch {
      return bad(res, "Amount must be a number");
    }
    if (amountCents <= 0 || amountCents > 100_000_000) return bad(res, "Amount must be between 0.01 and 1,000,000");
    if (!group.members.includes(paidBy)) return bad(res, "paidBy must be a group member");
    const among: string[] = Array.isArray(splitAmong) && splitAmong.length ? [...new Set(splitAmong as string[])] : group.members;
    if (among.some((m) => !group.members.includes(m))) return bad(res, "splitAmong can only contain group members");
    store.addExpense(group, { description: description.trim(), amountCents, paidBy, splitAmong: among });
    res.status(201).json(summarize(group));
  });

  app.delete("/api/groups/:id/expenses/:expenseId", (req, res) => {
    const group = store.getGroup(req.params.id);
    if (!group) return res.status(404).json({ error: "Group not found" });
    if (!store.deleteExpense(group, req.params.expenseId)) return res.status(404).json({ error: "Expense not found" });
    res.json(summarize(group));
  });

  app.use((err: Error & { type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.type === "entity.parse.failed") return bad(res, "Invalid JSON");
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
