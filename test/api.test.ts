import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { Store } from "../server/store";

let app: ReturnType<typeof createApp>;
beforeEach(() => {
  app = createApp(new Store());
});

async function newGroup() {
  const res = await request(app).post("/api/groups").send({ name: "Trip", members: ["Abebe", "Sara", "Liya"] }).expect(201);
  return res.body.id as string;
}

describe("groups API", () => {
  it("creates and lists groups", async () => {
    await newGroup();
    const list = await request(app).get("/api/groups").expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].members).toEqual(["Abebe", "Sara", "Liya"]);
  });

  it("rejects a group with fewer than 2 distinct members", async () => {
    await request(app).post("/api/groups").send({ name: "Solo", members: ["A", "A"] }).expect(400);
  });

  it("adds expenses and returns settlements", async () => {
    const id = await newGroup();
    await request(app)
      .post(`/api/groups/${id}/expenses`)
      .send({ description: "Hotel", amount: "300", paidBy: "Abebe", splitAmong: [] })
      .expect(201);
    const res = await request(app)
      .post(`/api/groups/${id}/expenses`)
      .send({ description: "Taxi", amount: 60, paidBy: "Sara", splitAmong: ["Sara", "Liya"] })
      .expect(201);
    expect(res.body.totalCents).toBe(36000);
    expect(res.body.balances).toEqual({ Abebe: 20000, Sara: -7000, Liya: -13000 });
    expect(res.body.settlements).toEqual([
      { from: "Liya", to: "Abebe", amountCents: 13000 },
      { from: "Sara", to: "Abebe", amountCents: 7000 },
    ]);
  });

  it("validates expenses", async () => {
    const id = await newGroup();
    const send = (body: object) => request(app).post(`/api/groups/${id}/expenses`).send(body);
    await send({ description: "", amount: 10, paidBy: "Abebe" }).expect(400);
    await send({ description: "x", amount: -5, paidBy: "Abebe" }).expect(400);
    await send({ description: "x", amount: "ten", paidBy: "Abebe" }).expect(400);
    await send({ description: "x", amount: 10, paidBy: "Stranger" }).expect(400);
    await send({ description: "x", amount: 10, paidBy: "Abebe", splitAmong: ["Stranger"] }).expect(400);
  });

  it("deletes an expense and updates balances", async () => {
    const id = await newGroup();
    const res = await request(app).post(`/api/groups/${id}/expenses`).send({ description: "x", amount: 30, paidBy: "Abebe" });
    const expenseId = res.body.expenses[0].id;
    const after = await request(app).delete(`/api/groups/${id}/expenses/${expenseId}`).expect(200);
    expect(after.body.settlements).toEqual([]);
    await request(app).delete(`/api/groups/${id}/expenses/${expenseId}`).expect(404);
  });

  it("returns 404 for unknown groups", async () => {
    await request(app).get("/api/groups/nope").expect(404);
  });
});
