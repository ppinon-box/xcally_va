const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const { handle } = require("../server");

let base;
const server = http.createServer(handle);
test.before(() => new Promise((r) => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); })));
test.after(() => server.close());

const KEY = { "X-API-Key": "celesta-demo-key", "Content-Type": "application/json" };
const post = (path, body, headers = KEY) => fetch(base + path, { method: "POST", headers, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));

test("health is open", async () => {
  const r = await fetch(base + "/health");
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status, "ok");
});

test("API key is required", async () => {
  const r = await post("/api/v1/branches", {}, { "Content-Type": "application/json" });
  assert.equal(r.status, 401);
});

test("data needs verification, then works", async () => {
  let r = await post("/api/v1/accounts", { customer_id: "1001" });
  assert.equal(r.status, 403);
  r = await post("/api/v1/verify-customer", { customer_id: "1001", pin: "0000" });
  assert.equal(r.body.verified, false);
  r = await post("/api/v1/verify-customer", { customer_id: "c-1001", pin: "1234" });
  assert.equal(r.body.verified, true);
  assert.equal(r.body.customer.first_name, "Maria");
  r = await post("/api/v1/accounts", { customer_id: "C-1001" });
  assert.equal(r.status, 200);
  assert.equal(r.body.accounts.length, 2);
  r = await post("/api/v1/transactions", { customer_id: "1001", limit: 3, account_type: "checking" });
  assert.equal(r.body.count, 3);
  r = await post("/api/v1/cards", { customer_id: "1001" });
  assert.equal(r.body.cards.find((c) => c.type === "credit").status, "in_delivery");
});

test("block card", async () => {
  await post("/api/v1/verify-customer", { customer_id: "1003", pin: "9999" });
  let r = await post("/api/v1/cards/block", { customer_id: "1003", card_last4: "5512", reason: "lost" });
  assert.equal(r.body.status, "blocked");
  assert.equal(r.body.replacement_ordered, true);
  r = await post("/api/v1/cards/block", { customer_id: "1003", card_last4: "0000", reason: "lost" });
  assert.equal(r.status, 404);
});

test("delivery and claim lookups by reference", async () => {
  let r = await post("/api/v1/card-delivery", { tracking_number: "cel-trk-55821" });
  assert.equal(r.body.status, "out_for_delivery");
  assert.equal(r.body.shipping_address, undefined);
  r = await post("/api/v1/claim-status", { claim_id: "20481" });
  assert.equal(r.body.status, "under_review");
  r = await post("/api/v1/claim-status", { claim_id: "CLM-99999" });
  assert.equal(r.status, 404);
});

test("handoff creates a case and the log redacts PINs", async () => {
  const r = await post("/api/v1/handoff", { customer_id: "1001", reason: "mortgage", summary: "Wants a mortgage quote" });
  assert.match(r.body.case_id, /^CASE-/);
  const log = await fetch(base + "/api/log").then((x) => x.json());
  assert.ok(log.calls.length > 0);
  assert.ok(!JSON.stringify(log).includes('"1234"'));
});
