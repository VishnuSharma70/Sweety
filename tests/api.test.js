import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../server/app.js";
import { db, migrate } from "../server/db.js";
const alice = request.agent(app),
  bob = request.agent(app);
const account = {
  name: "Test",
  email: randomUUID() + "@example.org",
  password: "test-password",
};
const second = { ...account, email: randomUUID() + "@example.org" };
const url = "/api/readings";
const reading = { date: "2020-02-29", slot: 0, value: 95 };
before(async () => {
  await migrate();
  for (const [agent, user] of [
    [alice, account],
    [bob, second],
  ])
    await agent.post("/api/auth/register").send(user).expect(201);
});
after(async () => {
  await db.query("DELETE FROM users WHERE email IN ($1,$2)", [
    account.email,
    second.email,
  ]);
  await db.end();
});
test("reject anonymous reads, duplicate accounts and wrong passwords", async () => {
  await request(app).get(url).expect(401);
  await request(app).post("/api/auth/register").send(account).expect(409);
  await request(app)
    .post("/api/auth/login")
    .send({ ...account, password: "wrong-password" })
    .expect(401);
  const result = await db.query(
    "SELECT password_hash FROM users WHERE email=$1",
    [account.email],
  );
  assert.match(result.rows[0].password_hash, /^\$2/);
});
test("logout revokes a session", async () => {
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send(account).expect(200);
  await agent.post("/api/auth/logout").expect(204);
  await agent.get(url).expect(401);
});
for (const bad of [
  { value: null },
  { value: 39 },
  { value: 601 },
  { value: 40.1 },
  { date: "2021-02-29" },
  { date: "2999-01-01" },
  { slot: 4 },
]) {
  test("reject " + JSON.stringify(bad), async () => {
    await alice
      .post(url)
      .send({ ...reading, ...bad })
      .expect(400);
  });
}
test("only owner can see, edit or delete a reading", async () => {
  const { body } = await alice.post(url).send(reading).expect(201);
  const path = url + "/" + body.id;
  assert.equal((await bob.get(url)).body.total, 0);
  assert.equal(
    (await bob.get("/api/reports/daily?date=" + reading.date)).body.count,
    0,
  );
  await bob.put(path).send(reading).expect(404);
  await bob.delete(path).expect(404);
  await alice
    .put(path)
    .send({ ...reading, value: 130 })
    .expect(200);
  assert.equal((await alice.get(url)).body.items[0].value, 130);
  await alice.delete(path).expect(204);
});
test("slot uniqueness, four-reading cap, boundaries and pagination", async () => {
  const data = { ...reading, date: "2021-06-01" };
  const results = await Promise.all(
    [1, 2].map(() => alice.post(url).send(data)),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  for (const [slot, value] of [
    [1, 40],
    [2, 600],
    [3, 100],
  ])
    await alice
      .post(url)
      .send({ ...data, slot, value })
      .expect(201);
  const fifth = await alice.post(url).send(data).expect(409);
  assert.match(fifth.body.error, /4 readings/);
  const { body } = await alice.get(url + "?page=2&limit=2");
  assert.deepEqual(
    body.items.map((r) => r.value),
    [600, 100],
  );
  await alice
    .put(url + "/" + body.items[0].id)
    .send(data)
    .expect(409);
});
test("previous December, MTD cutoff, daily ordering and rounding", async () => {
  for (const [date, slot, value] of [
    ["2019-12-31", 1, 150],
    ["2020-01-01", 0, 40],
    ["2020-01-02", 2, 96],
    ["2020-01-02", 0, 120],
    ["2020-01-03", 0, 600],
  ])
    await alice.post(url).send({ date, slot, value }).expect(201);
  const get = async (p) =>
    (await alice.get("/api/reports/" + p + "?date=2020-01-02").expect(200))
      .body;
  const m = await get("monthly");
  assert.deepEqual(
    [m.start, m.end, m.count, m.average],
    ["2019-12-01", "2019-12-31", 1, 150],
  );
  const t = await get("mtd");
  assert.deepEqual(
    [t.count, t.lowest, t.highest, t.average],
    [3, 40, 120, 85.3],
  );
  assert.deepEqual(
    (await get("daily")).items.map((r) => r.slot),
    [0, 2],
  );
});
