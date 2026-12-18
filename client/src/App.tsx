import { useEffect, useState } from "react";
import { api, type GroupSummary } from "./api";
import GroupView from "./GroupView";

export default function App() {
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [members, setMembers] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.listGroups().then(setGroups).catch((e) => setError(e.message));
  }, [selected]);

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const list = members.split(",").map((m) => m.trim()).filter(Boolean);
      const group = await api.createGroup(name, list);
      setName("");
      setMembers("");
      setSelected(group.id);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (selected) return <GroupView id={selected} onBack={() => setSelected(null)} />;

  return (
    <main>
      <h1>Split It</h1>
      <p className="muted">Track shared expenses and see who pays whom.</p>

      <section className="card">
        <h2>New group</h2>
        <form onSubmit={createGroup}>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Weekend trip" />
          </label>
          <label>
            Members (comma separated)
            <input value={members} onChange={(e) => setMembers(e.target.value)} placeholder="Abebe, Sara, Liya" />
          </label>
          <button type="submit">Create group</button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Your groups</h2>
        {groups.length === 0 ? (
          <p className="muted">No groups yet.</p>
        ) : (
          <ul className="list">
            {groups.map((g) => (
              <li key={g.id}>
                <button className="link" onClick={() => setSelected(g.id)}>
                  {g.name}
                </button>
                <span className="muted"> {g.members.join(", ")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
