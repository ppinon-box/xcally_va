// Generates the files to load into XCALLY Virtual Agent from faq.json and the tool list below.
//   node build.js [BASE_URL] [API_KEY]
// BASE_URL defaults to https://celesta-bank-api.onrender.com, API_KEY to celesta-demo-key.
const fs = require("fs");
const path = require("path");

const BASE_URL = (process.argv[2] || "https://celesta-bank-api.onrender.com").replace(/\/$/, "");
const API_KEY = process.argv[3] || "celesta-demo-key";
const here = (...p) => path.join(__dirname, ...p);

// ---------- knowledge base ----------
const kb = JSON.parse(fs.readFileSync(here("knowledge-base", "faq.json"), "utf8"));
const topics = [...new Set(kb.intents.map((i) => i.topic))];
let md = `# ${kb.bank}: customer FAQ\n\n> ${kb.note}\n\n`;
md += "Each entry lists the customer's question, other ways customers ask it, and the answer the assistant should give.\n\n";
for (const t of topics) {
  md += `## ${t}\n\n`;
  for (const i of kb.intents.filter((x) => x.topic === t)) {
    md += `### ${i.question}\n\n`;
    md += `Customers may also ask: ${i.phrasings.map((p) => `"${p}"`).join(", ")}.\n\n`;
    md += `${i.answer}\n\n`;
  }
}
fs.writeFileSync(here("knowledge-base", "celesta-bank-faq.md"), md);

const csvCell = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
const csv = ["intent_id,topic,question,sample_phrasings,answer,api_tool,handoff"]
  .concat(kb.intents.map((i) => [i.id, i.topic, i.question, i.phrasings.join(" | "), i.answer, i.api_tool || "", i.handoff ? "yes" : i.handoff_suggested ? "offer" : ""].map(csvCell).join(",")))
  .join("\n");
fs.writeFileSync(here("knowledge-base", "celesta-bank-faq.csv"), csv + "\n");

// ---------- webhook tools ----------
const prop = (type, description, extra = {}) => ({ type, description, dynamic_variable: "", constant_value: "", value_type: "llm_prompt", ...extra });
const CUSTOMER_ID = prop("string", "The verified customer's number, exactly as returned by verify_customer (for example C-1001).");

const tools = [
  {
    name: "verify_customer",
    description: "Verify the customer's identity. Call this before any tool that returns account, card, delivery or claim data for the customer. Ask the customer for their customer number and their 4-digit telephone banking PIN first. Never repeat the PIN back.",
    path: "/api/v1/verify-customer",
    required: ["customer_id", "pin"],
    properties: { customer_id: prop("string", "The customer number the customer gave, for example 1001 or C-1001."), pin: prop("string", "The customer's 4-digit telephone banking PIN.") },
  },
  {
    name: "get_accounts",
    description: "Get the verified customer's accounts with available and current balances. Use when the customer asks about their balance or their accounts.",
    path: "/api/v1/accounts",
    required: ["customer_id"],
    properties: { customer_id: CUSTOMER_ID },
  },
  {
    name: "get_recent_transactions",
    description: "Get the verified customer's most recent transactions, newest first. Use when the customer asks what they spent, whether a payment arrived, or about a specific charge.",
    path: "/api/v1/transactions",
    required: ["customer_id"],
    properties: {
      customer_id: CUSTOMER_ID,
      account_type: prop("string", "Which accounts to include: checking, savings, or all. Use all if the customer did not say.", { enum: ["checking", "savings", "all"] }),
      limit: prop("number", "How many transactions to return, from 1 to 20. Use 5 if the customer did not say."),
    },
  },
  {
    name: "get_cards",
    description: "Get the verified customer's debit and credit cards with their status (active, blocked, in_delivery), last 4 digits, limits and tracking number when a card is being delivered.",
    path: "/api/v1/cards",
    required: ["customer_id"],
    properties: { customer_id: CUSTOMER_ID },
  },
  {
    name: "block_card",
    description: "Block one of the verified customer's cards immediately. Use when a card is lost, stolen, damaged or the customer suspects fraud. Confirm the last 4 digits and the reason with the customer before calling. A replacement is ordered automatically unless the reason is temporary.",
    path: "/api/v1/cards/block",
    required: ["customer_id", "card_last4", "reason"],
    properties: {
      customer_id: CUSTOMER_ID,
      card_last4: prop("string", "The last 4 digits of the card to block."),
      reason: prop("string", "Why the card is being blocked.", { enum: ["lost", "stolen", "damaged", "suspected_fraud", "temporary"] }),
    },
  },
  {
    name: "track_card_delivery",
    description: "Track the delivery of a new or replacement card. Send tracking_number when the customer has one (it starts with CEL-TRK); this does not need verification. Otherwise send customer_id of a verified customer to list all their card deliveries.",
    path: "/api/v1/card-delivery",
    required: [],
    properties: { tracking_number: prop("string", "The tracking number, for example CEL-TRK-55821. Leave empty if the customer does not have it."), customer_id: prop("string", "The verified customer's number. Only needed when there is no tracking number.") },
  },
  {
    name: "get_claim_status",
    description: "Get the status of a dispute or fraud claim. Send claim_id when the customer has the reference (it starts with CLM); this does not need verification. Otherwise send customer_id of a verified customer to list all their claims.",
    path: "/api/v1/claim-status",
    required: [],
    properties: { claim_id: prop("string", "The claim reference, for example CLM-20481. Leave empty if the customer does not have it."), customer_id: prop("string", "The verified customer's number. Only needed when there is no claim reference.") },
  },
  {
    name: "find_branches",
    description: "Find Celesta Bank branches, their address, opening hours and services. Does not need verification.",
    path: "/api/v1/branches",
    required: [],
    properties: { city: prop("string", "The city the customer is interested in. Leave empty to list all branches.") },
  },
  {
    name: "create_handoff_case",
    description: "Register a handoff case in the bank's CRM with a short summary before transferring the conversation to a live agent, so the agent does not need to ask again. Call it right before the transfer.",
    path: "/api/v1/handoff",
    required: ["reason", "summary"],
    properties: {
      customer_id: prop("string", "The verified customer's number, or empty if the customer was not verified."),
      reason: prop("string", "Short reason for the handoff.", { enum: ["customer_request", "mortgage", "loan", "complaint", "fraud", "dispute", "card_limits", "close_account", "unresolved"] }),
      priority: prop("string", "urgent for fraud or a stolen card, high for complaints, otherwise normal.", { enum: ["normal", "high", "urgent"] }),
      summary: prop("string", "Two or three sentences summarising what the customer needs and what was already done in this conversation."),
    },
  },
];

fs.mkdirSync(here("tools"), { recursive: true });
for (const t of tools) {
  const json = {
    type: "webhook",
    name: t.name,
    description: t.description,
    response_timeout_secs: 20,
    interruption_mode: "allow",
    force_pre_tool_speech: false,
    assignments: [],
    tool_call_sound: null,
    tool_call_sound_behavior: "always",
    dynamic_variables: { dynamic_variable_placeholders: {} },
    execution_mode: "immediate",
    api_schema: {
      request_headers: { "X-API-Key": API_KEY },
      url: BASE_URL + t.path,
      method: "POST",
      path_params_schema: {},
      query_params_schema: null,
      request_body_schema: { description: "", dynamic_variable: "", is_omitted: false, type: "object", required: t.required, properties: t.properties },
      content_type: "application/json",
      auth_connection: null,
    },
  };
  if (t.name === "verify_customer") {
    // Saves the verified customer number in a dynamic variable ({{customer_id}}) for the rest of the conversation.
    json.assignments = [{ source: "response", dynamic_variable: "customer_id", value_path: "customer.customer_id", sanitize: false, preserve_native_type: false }];
  }
  fs.writeFileSync(here("tools", `${t.name}.json`), JSON.stringify(json, null, 2) + "\n");
}
console.log(`Wrote ${kb.intents.length} FAQ entries and ${tools.length} tools (base URL ${BASE_URL}).`);
