import { useEffect, useState } from "react";
import { formatCents } from "../../shared/settle";
import { api, type GroupDetail } from "./api";

export default function GroupView({ id, onBack }: { id: string; onBack: () => void }) {
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [splitAmong, setSplitAmong] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getGroup(id)
      .then((g) => {
        setGroup(g);
        setPaidBy(g.members[0]);
        setSplitAmong(g.members);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  if (!group) return <main>{error ? <p className="error">{error}</p> : <p>Loading...</p>}</main>;

  function toggle(member: string) {
    setSplitAmong((cur) => (cur.includes(member) ? cur.filter((m) => m !== member) : [...cur, member]));
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      setGroup(await api.addExpense(id, { description, amount, paidBy, splitAmong }));
      setDescription("");
      setAmount("");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(expenseId: string) {
    setGroup(await api.deleteExpense(id, expenseId));
  }

  return (
    <main>
      <button className="link" onClick={onBack}>
        ← All groups
      </button>
      <h1>{group.name}</h1>
      <p className="muted">Total spent: {formatCents(group.totalCents)}</p>

      <section className="card">
        <h2>Add expense</h2>
        <form onSubmit={addExpense}>
          <label>
            Description
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Dinner" />
          </label>
          <label>
            Amount
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="450.00" />
          </label>
          <label>
            Paid by
            <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {group.members.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>Split between</legend>
            {group.members.map((m) => (
              <label key={m} className="inline">
                <input type="checkbox" checked={splitAmong.includes(m)} onChange={() => toggle(m)} /> {m}
              </label>
            ))}
          </fieldset>
          <button type="submit">Add</button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Settle up</h2>
        {group.settlements.length === 0 ? (
          <p className="muted">Everyone is even.</p>
        ) : (
          <ul className="list">
            {group.settlements.map((t, i) => (
              <li key={i}>
                <strong>{t.from}</strong> pays <strong>{t.to}</strong> {formatCents(t.amountCents)}
              </li>
            ))}
          </ul>
        )}
        <h3>Balances</h3>
        <ul className="list">
          {Object.entries(group.balances).map(([m, b]) => (
            <li key={m} className={b < 0 ? "neg" : b > 0 ? "pos" : ""}>
              {m}: {b > 0 ? "+" : ""}
              {formatCents(b)}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Expenses</h2>
        {group.expenses.length === 0 ? (
          <p className="muted">No expenses yet.</p>
        ) : (
          <ul className="list">
            {group.expenses.map((e) => (
              <li key={e.id}>
                {e.description}: {formatCents(e.amountCents)} paid by {e.paidBy}, split by {e.splitAmong.join(", ")}{" "}
                <button className="link danger" onClick={() => remove(e.id)}>
                  delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
