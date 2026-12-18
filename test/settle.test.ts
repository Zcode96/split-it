import { describe, expect, it } from "vitest";
import { computeBalances, formatCents, settleUp, splitEvenly, toCents, type Expense } from "../shared/settle";

const exp = (amountCents: number, paidBy: string, splitAmong: string[]): Expense => ({
  id: Math.random().toString(),
  description: "x",
  amountCents,
  paidBy,
  splitAmong,
  createdAt: "",
});

describe("money helpers", () => {
  it("converts to cents without float errors", () => {
    expect(toCents("0.1") + toCents("0.2")).toBe(30);
    expect(toCents(19.99)).toBe(1999);
    expect(() => toCents("abc")).toThrow();
  });

  it("formats cents", () => {
    expect(formatCents(1250)).toBe("12.50");
    expect(formatCents(-5)).toBe("-0.05");
  });

  it("splits so shares always add up to the total", () => {
    expect(splitEvenly(1000, ["a", "b", "c"])).toEqual({ a: 334, b: 333, c: 333 });
    const shares = splitEvenly(1001, ["a", "b", "c", "d", "e", "f", "g"]);
    expect(Object.values(shares).reduce((s, v) => s + v, 0)).toBe(1001);
  });
});

describe("balances and settling up", () => {
  it("computes balances that sum to zero", () => {
    const b = computeBalances(["a", "b", "c"], [exp(3000, "a", ["a", "b", "c"]), exp(1000, "b", ["b", "c"])]);
    expect(b).toEqual({ a: 2000, b: -500, c: -1500 });
    expect(Object.values(b).reduce((s, v) => s + v, 0)).toBe(0);
  });

  it("settles a simple case in one payment", () => {
    expect(settleUp({ a: 500, b: -500 })).toEqual([{ from: "b", to: "a", amountCents: 500 }]);
  });

  it("uses at most n-1 payments and clears every balance", () => {
    const balances = { a: 4000, b: -1000, c: -2500, d: 1500, e: -2000 };
    const transfers = settleUp(balances);
    expect(transfers.length).toBeLessThanOrEqual(4);
    const after = { ...balances };
    for (const t of transfers) {
      after[t.from as keyof typeof after] += t.amountCents;
      after[t.to as keyof typeof after] -= t.amountCents;
    }
    expect(Object.values(after).every((v) => v === 0)).toBe(true);
  });

  it("returns no payments when everyone is even", () => {
    expect(settleUp({ a: 0, b: 0 })).toEqual([]);
  });
});
