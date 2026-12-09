// Celesta Bank mock API: a fictional banking backend for the XCALLY Virtual Agent demo.
// Plain Node.js (no dependencies). Run: node server.js  (PORT defaults to 3000)

const http = require("http");
const { URL } = require("url");
const fs = require("fs");
const path = require("path");
const { buildData } = require("./data");

const PORT = Number(process.env.PORT) || 3000;
const API_KEY = process.env.DEMO_API_KEY || "celesta-demo-key";
const VERIFY_TTL_MS = 60 * 60 * 1000; // a verification lasts one hour
const LOG_SIZE = 100;

let db = buildData();
const verified = new Map(); // customer_id -> timestamp
const callLog = [];
let caseCounter = 7000;
const startedAt = new Date().toISOString();
const consoleHtml = fs.readFileSync(path.join(__dirname, "console.html"));

// ---------- helpers ----------
function send(res, status, body, extraHeaders = {}) {
  const payload = typeof body === "string" ? body : JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "Content-Type": typeof body === "string" ? "text/html; charset=utf-8" : "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, X-API-Key, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(payload);
}

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 100_000) reject(new ApiError(413, "payload_too_large", "Request body is too large."));
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ApiError(400, "invalid_json", "Request body must be valid JSON."));
      }
    });
    req.on("error", reject);
  });
}

// Accept "1001", "c1001", "C-1001", "customer 1001" ...
function normalizeCustomerId(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits ? `C-${digits}` : "";
}

function requireCustomer(rawId) {
  const id = normalizeCustomerId(rawId);
  const customer = db.customers[id];
  if (!customer) throw new ApiError(404, "customer_not_found", `No customer found with number ${rawId}.`);
  const at = verified.get(id);
  if (!at || Date.now() - at > VERIFY_TTL_MS) {
    throw new ApiError(403, "customer_not_verified", "Identity not verified. Call verify_customer with the customer number and PIN first.");
  }
  return customer;
}

const money = (n) => Math.round(n * 100) / 100;
const publicCustomer = (c) => ({ customer_id: c.customer_id, first_name: c.first_name, last_name: c.last_name, segment: c.segment });

function logCall(entry) {
  callLog.unshift(entry);
  if (callLog.length > LOG_SIZE) callLog.pop();
}

// Strip secrets before logging request bodies.
function redact(body) {
  if (!body || typeof body !== "object") return body;
  const copy = { ...body };
  if ("pin" in copy) copy.pin = "****";
  return copy;
}

// ---------- routes ----------
// Each handler gets ({ body }) and returns a JSON-serialisable object.
const routes = [];
const route = (method, pattern, handler) => routes.push({ method, regex: new RegExp("^" + pattern + "/?$"), handler });

// All Virtual Agent tools are POST + JSON body: that is what the XCALLY VA webhook tool form
// supports out of the box (URL, method, headers, request body properties).

route("POST", "/api/v1/verify-customer", ({ body }) => {
  const id = normalizeCustomerId(body.customer_id);
  const customer = db.customers[id];
  const pin = String(body.pin || "").replace(/\D/g, "");
  if (!customer || customer.pin !== pin) {
    return { verified: false, message: "The customer number or PIN is not correct." };
  }
  verified.set(id, Date.now());
  return { verified: true, customer: publicCustomer(customer) };
});

route("POST", "/api/v1/accounts", ({ body }) => {
  const c = requireCustomer(body.customer_id);
  const accounts = db.accounts.filter((a) => a.customer_id === c.customer_id).map(({ customer_id, ...a }) => a);
  const total = money(accounts.reduce((s, a) => s + a.available_balance, 0));
  return { customer_id: c.customer_id, as_of: new Date().toISOString(), accounts, total_available_balance: total, currency: "USD" };
});

route("POST", "/api/v1/transactions", ({ body }) => {
  const c = requireCustomer(body.customer_id);
  const limit = Math.min(Math.max(parseInt(body.limit, 10) || 5, 1), 20);
  const type = String(body.account_type || "").toLowerCase();
  const own = db.accounts.filter((a) => a.customer_id === c.customer_id);
  const accounts = own.filter((a) => !type || type === "all" || a.type === type);
  const ids = new Set(accounts.map((a) => a.account_id));
  const transactions = db.transactions
    .filter((t) => ids.has(t.account_id))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
    .map((t) => ({ ...t, account: own.find((a) => a.account_id === t.account_id).nickname }));
  return { customer_id: c.customer_id, count: transactions.length, transactions };
});

route("POST", "/api/v1/cards", ({ body }) => {
  const c = requireCustomer(body.customer_id);
  const cards = db.cards.filter((k) => k.customer_id === c.customer_id).map(({ customer_id, ...k }) => k);
  return { customer_id: c.customer_id, cards };
});

route("POST", "/api/v1/cards/block", ({ body }) => {
  const c = requireCustomer(body.customer_id);
  const last4 = String(body.card_last4 || "").replace(/\D/g, "").slice(-4);
  const card = db.cards.find((k) => k.customer_id === c.customer_id && k.last4 === last4);
  if (!card) throw new ApiError(404, "card_not_found", `No card ending in ${last4 || "?"} for this customer.`);
  if (card.status === "blocked") return { card_id: card.card_id, last4, status: "blocked", message: "This card was already blocked." };
  const reason = ["lost", "stolen", "damaged", "suspected_fraud", "temporary"].includes(body.reason) ? body.reason : "temporary";
  card.status = "blocked";
  card.block_reason = reason;
  card.blocked_on = new Date().toISOString().slice(0, 10);
  const replacement = reason !== "temporary";
  return {
    card_id: card.card_id,
    last4,
    status: "blocked",
    reason,
    replacement_ordered: replacement,
    replacement_eta_business_days: replacement ? 5 : null,
    reference: `BLK-${Date.now().toString().slice(-6)}`,
  };
});

// Track a card delivery by tracking number (no verification needed, no personal data returned)
// or list all deliveries for a verified customer.
route("POST", "/api/v1/card-delivery", ({ body }) => {
  const tracking = String(body.tracking_number || "").trim().toUpperCase();
  if (tracking) {
    const d = db.deliveries[tracking];
    if (!d) throw new ApiError(404, "tracking_not_found", `No delivery found with tracking number ${tracking}.`);
    const { customer_id, shipping_address, ...pub } = d;
    return pub;
  }
  if (!body.customer_id) throw new ApiError(400, "missing_parameter", "Send tracking_number, or customer_id of a verified customer.");
  const c = requireCustomer(body.customer_id);
  const deliveries = Object.values(db.deliveries).filter((d) => d.customer_id === c.customer_id).map(({ customer_id, ...d }) => d);
  return { customer_id: c.customer_id, deliveries };
});

// Claim / dispute status by reference (no verification needed) or all claims of a verified customer.
route("POST", "/api/v1/claim-status", ({ body }) => {
  const raw = String(body.claim_id || "").trim();
  if (raw) {
    const id = "CLM-" + raw.replace(/\D/g, "");
    const k = db.claims[id];
    if (!k) throw new ApiError(404, "claim_not_found", `No claim found with reference ${raw}.`);
    const { customer_id, ...pub } = k;
    return pub;
  }
  if (!body.customer_id) throw new ApiError(400, "missing_parameter", "Send claim_id, or customer_id of a verified customer.");
  const c = requireCustomer(body.customer_id);
  const claims = Object.values(db.claims).filter((k) => k.customer_id === c.customer_id).map(({ customer_id, ...k }) => k);
  return { customer_id: c.customer_id, claims };
});

route("POST", "/api/v1/branches", ({ body }) => {
  const city = String(body.city || "").toLowerCase();
  const branches = db.branches.filter((b) => !city || b.city.toLowerCase().includes(city));
  return { count: branches.length, branches };
});

route("POST", "/api/v1/handoff", ({ body }) => {
  const id = normalizeCustomerId(body.customer_id);
  const customer = db.customers[id];
  caseCounter += 1;
  return {
    case_id: `CASE-${caseCounter}`,
    queue: body.queue || "Celesta Live Support",
    priority: ["low", "normal", "high", "urgent"].includes(body.priority) ? body.priority : "normal",
    customer: customer && verified.has(id) ? publicCustomer(customer) : null,
    reason: body.reason || "not specified",
    summary: body.summary || "",
    estimated_wait_minutes: 2,
    created_at: new Date().toISOString(),
  };
});

// ---------- server ----------
async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const p = url.pathname;

  if (req.method === "OPTIONS") return send(res, 204, "");
  if (req.method === "GET" && (p === "/" || p === "/console")) return send(res, 200, consoleHtml.toString());
  if (req.method === "GET" && p === "/health") return send(res, 200, { status: "ok", service: "celesta-bank-mock-api", started_at: startedAt, uptime_s: Math.round(process.uptime()) });
  if (req.method === "GET" && p === "/api/log") return send(res, 200, { calls: callLog });

  const started = Date.now();
  let status = 200;
  let result;
  let body = {};
  try {
    if (p === "/api/reset" && req.method === "POST") {
      checkKey(req);
      db = buildData();
      verified.clear();
      callLog.length = 0;
      return send(res, 200, { reset: true });
    }
    const r = routes.find((x) => x.method === req.method && x.regex.test(p));
    if (!r) throw new ApiError(404, "not_found", `No route for ${req.method} ${p}.`);
    checkKey(req);
    if (req.method === "POST") body = await readBody(req);
    result = r.handler({ body });
  } catch (err) {
    status = err instanceof ApiError ? err.status : 500;
    result = { error: err instanceof ApiError ? err.code : "internal_error", message: err.message };
    if (!(err instanceof ApiError)) console.error(err);
  }
  if (p.startsWith("/api/v1/")) {
    logCall({ at: new Date().toISOString(), method: req.method, path: p + (url.search || ""), status, ms: Date.now() - started, request: req.method === "POST" ? redact(body) : undefined, response: result });
  }
  send(res, status, result);
}

function checkKey(req) {
  const auth = req.headers["authorization"] || "";
  const key = req.headers["x-api-key"] || (auth.startsWith("Bearer ") ? auth.slice(7) : "");
  if (key !== API_KEY) throw new ApiError(401, "unauthorized", "Missing or invalid API key. Send it in the X-API-Key header.");
}

if (require.main === module) {
  http.createServer(handle).listen(PORT, () => console.log(`Celesta Bank mock API listening on :${PORT}`));
}

module.exports = { handle };
