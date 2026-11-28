import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker from "./worker.mjs";

function createDatabase() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("./drizzle/0000_marketplace.sql", import.meta.url), "utf8"));
  return {
    prepare(sql) {
      return { bind(...values) {
        const query = db.prepare(sql);
        return {
          first: () => query.get(...values),
          all: () => ({ results: query.all(...values) }),
          run: () => ({ meta: query.run(...values) }),
        };
      } };
    },
    batch(statements) {
      db.exec("BEGIN");
      try {
        const results = statements.map(statement => statement.run());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

const origin = "https://cloudcxo.example";
const owner = "customer";
const talent = "candidate";
const staff = "reviewer";
const person = { name: "Test Talent", email: "talent-private@example.net", phone: "+1 650 555 0123", consent: true };
const buyer = { name: "Test Buyer", company: "Private Works Limited", email: "buyer-private@example.net", phone: "+1 650 555 0144", consent: true };
const role = { role: "Forward Deployed Engineer", skills: "Python, APIs", experience: 4, mode: "Hybrid", city: "Bengaluru", summary: "Integrate a workflow and establish acceptance criteria." };
const requirement = { ...role, title: "AI workflow delivery", sector: "Manufacturing", engagement: "Contract" };

test("the marketplace gates publication, scoring, identities and contact releases", async () => {
  const env = { DB: createDatabase(), CLOUDCXO_TEAM_EMAILS: "reviewer@example.com" };
  async function call(path, user, body, expected = 200, requestOrigin = origin) {
    const headers = user ? { "oai-authenticated-user-id": user, "oai-authenticated-user-email": user + "@example.com" } : {};
    const request = new Request(origin + path, body === undefined ? { headers } : {
      method: "POST", headers: { ...headers, origin: requestOrigin, "content-type": "application/json" }, body: JSON.stringify(body),
    });
    const response = await worker.fetch(request, env);
    const result = await response.json();
    assert.equal(response.status, expected, path + " " + JSON.stringify(result));
    return result;
  }
  const post = (path, user, body, expected) => call(path, user, body, expected);
  const get = (path, user, expected) => call(path, user, undefined, expected);
  assert.equal((await get("/api/requirements")).total, 0);
  await post("/api/customer", undefined, buyer, 401);
  await call("/api/customer", owner, buyer, 403, "https://other.example");
  await get("/api/team", owner, 403);
  await post("/api/customer", owner, buyer);
  await post("/api/requirements", owner, { ...requirement, summary: "Contact buyer@example.net" }, 400);
  await post("/api/requirements", owner, { ...requirement, summary: "A project at Private Works Limited" }, 400);
  await post("/api/requirements", owner, requirement);
  await post("/api/candidate", talent, { ...role, ...person, city: "Bangalore", role: "FDE" });
  assert.equal((await get("/api/requirements")).total, 0);
  const queue = await get("/api/team", staff);
  assert.equal(queue.requirements[0].company, buyer.company);
  const id = queue.requirements[0].id;
  const candidate = queue.candidates[0].id;
  await post("/api/team/review", owner, { kind: "requirement", id, action: "approve" }, 403);
  await post("/api/team/review", staff, { kind: "requirement", id, action: "approve" });
  const board = await get("/api/requirements?q=Python&mode=Hybrid");
  assert.equal(board.total, 1);
  assert(!("company" in board.items[0]));
  assert(!("email" in board.items[0]));
  assert(!("owner" in board.items[0]));
  assert.equal((await get("/api/requirements?q=no-match")).total, 0);
  assert.equal((await get("/api/matches?id=" + id, owner)).total, 0);
  await post("/api/team/review", staff, { kind: "candidate", id: candidate, action: "approve" });
  await get("/api/matches?id=" + id, "outsider", 404);
  const matches = (await get("/api/matches?id=" + id, owner)).items;
  assert.equal(matches[0].match.score, 100);
  assert.equal(matches[0].id, candidate);
  assert(!("name" in matches[0]));
  assert(!("phone" in matches[0]));
  assert.equal((await get("/api/recommended", talent)).items[0].match.score, 100);
  const contact = `/api/contact?requirement=${id}&candidate=${candidate}`;
  const introduction = { requirement: id, candidate };
  await get(contact, owner, 403);
  await post("/api/introduction", "outsider", introduction, 409);
  await post("/api/introduction", owner, introduction);
  await get(contact, talent, 403);
  await post("/api/team/review", staff, { kind: "introduction", ...introduction, action: "approve" });
  assert.deepEqual(await get(contact, owner), { name: person.name, email: person.email, phone: person.phone });
  assert.deepEqual(await get(contact, talent), { company: buyer.company, name: buyer.name, email: buyer.email, phone: buyer.phone });
  await get(contact, "outsider", 403);
  await post("/api/candidate", talent, { ...role, ...person, consent: false });
  await get(contact, owner, 403);
  assert.equal((await get("/api/matches?id=" + id, owner)).total, 0);
  await post("/api/team/review", staff, { kind: "candidate", id: candidate, action: "approve" });
  await post("/api/introduction", owner, introduction, 409);
  await post("/api/close", owner, { id });
  assert.equal((await get("/api/requirements")).total, 0);
});
