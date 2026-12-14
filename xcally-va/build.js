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

// Spanish version (main language of the demo agent)
const es = JSON.parse(fs.readFileSync(here("knowledge-base", "faq.es.json"), "utf8"));
let mdEs = `# ${es.title}\n\n> ${es.note}\n\n${es.intro}\n\n`;
for (const t of [...new Set(es.intents.map((i) => i.topic))]) {
  mdEs += `## ${t}\n\n`;
  for (const i of es.intents.filter((x) => x.topic === t)) {
    mdEs += `### ${i.question}\n\n${es.also}: ${i.phrasings.map((p) => `"${p}"`).join(", ")}.\n\n${i.answer}\n\n`;
  }
}
fs.writeFileSync(here("knowledge-base", "celesta-bank-faq.es.md"), mdEs);

const csvCell = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
const csv = ["intent_id,topic,question,sample_phrasings,answer,api_tool,handoff"]
  .concat(kb.intents.map((i) => [i.id, i.topic, i.question, i.phrasings.join(" | "), i.answer, i.api_tool || "", i.handoff ? "yes" : i.handoff_suggested ? "offer" : ""].map(csvCell).join(",")))
  .join("\n");
fs.writeFileSync(here("knowledge-base", "celesta-bank-faq.csv"), csv + "\n");

// ---------- webhook tools ----------
const prop = (type, description, extra = {}) => ({ type, description, dynamic_variable: "", constant_value: "", value_type: "llm_prompt", ...extra });
const CUSTOMER_ID = prop("string", "Número del cliente verificado, tal como lo devolvió verify_customer (por ejemplo C-1001).");

const tools = [
  {
    name: "verify_customer",
    description: "Verifica la identidad del cliente. Úsala antes de cualquier herramienta que devuelva datos de cuentas, tarjetas, envíos o aclaraciones del cliente. Primero pide al cliente su número de cliente y su NIP de banca telefónica de 4 dígitos. Nunca repitas el NIP.",
    path: "/api/v1/verify-customer",
    required: ["customer_id", "pin"],
    properties: { customer_id: prop("string", "El número de cliente que dio el cliente, por ejemplo 1001 o C-1001."), pin: prop("string", "El NIP de banca telefónica de 4 dígitos del cliente.") },
  },
  {
    name: "get_accounts",
    description: "Obtiene las cuentas del cliente verificado con su saldo disponible y actual. Úsala cuando el cliente pregunte por su saldo o sus cuentas.",
    path: "/api/v1/accounts",
    required: ["customer_id"],
    properties: { customer_id: CUSTOMER_ID },
  },
  {
    name: "get_recent_transactions",
    description: "Obtiene los movimientos más recientes del cliente verificado, del más nuevo al más antiguo. Úsala cuando el cliente pregunte en qué gastó, si llegó un pago o por un cargo concreto.",
    path: "/api/v1/transactions",
    required: ["customer_id"],
    properties: {
      customer_id: CUSTOMER_ID,
      account_type: prop("string", "Qué cuentas incluir: checking (cheques), savings (ahorro) o all (todas). Usa all si el cliente no lo dijo.", { enum: ["checking", "savings", "all"] }),
      limit: prop("number", "Cuántos movimientos devolver, de 1 a 20. Usa 5 si el cliente no lo dijo."),
    },
  },
  {
    name: "get_cards",
    description: "Obtiene las tarjetas de débito y crédito del cliente verificado con su estado (active, blocked, in_delivery), últimos 4 dígitos, límites y número de guía si la tarjeta está en camino.",
    path: "/api/v1/cards",
    required: ["customer_id"],
    properties: { customer_id: CUSTOMER_ID },
  },
  {
    name: "block_card",
    description: "Bloquea de inmediato una tarjeta del cliente verificado. Úsala si la tarjeta se perdió, fue robada, está dañada o el cliente sospecha fraude. Confirma con el cliente los últimos 4 dígitos y el motivo antes de llamarla. Se pide una reposición automáticamente salvo que el motivo sea temporary.",
    path: "/api/v1/cards/block",
    required: ["customer_id", "card_last4", "reason"],
    properties: {
      customer_id: CUSTOMER_ID,
      card_last4: prop("string", "Los últimos 4 dígitos de la tarjeta a bloquear."),
      reason: prop("string", "Motivo del bloqueo.", { enum: ["lost", "stolen", "damaged", "suspected_fraud", "temporary"] }),
    },
  },
  {
    name: "track_card_delivery",
    description: "Rastrea el envío de una tarjeta nueva o de reposición. Envía tracking_number si el cliente lo tiene (empieza con CEL-TRK); así no hace falta verificar. Si no, envía customer_id de un cliente verificado para ver todos sus envíos.",
    path: "/api/v1/card-delivery",
    required: [],
    properties: { tracking_number: prop("string", "Número de guía, por ejemplo CEL-TRK-55821. Déjalo vacío si el cliente no lo tiene."), customer_id: prop("string", "Número del cliente verificado. Solo si no hay número de guía.") },
  },
  {
    name: "get_claim_status",
    description: "Consulta el estado de una aclaración o reclamo por fraude. Envía claim_id si el cliente tiene el folio (empieza con CLM); así no hace falta verificar. Si no, envía customer_id de un cliente verificado para ver todas sus aclaraciones.",
    path: "/api/v1/claim-status",
    required: [],
    properties: { claim_id: prop("string", "Folio de la aclaración, por ejemplo CLM-20481. Déjalo vacío si el cliente no lo tiene."), customer_id: prop("string", "Número del cliente verificado. Solo si no hay folio.") },
  },
  {
    name: "find_branches",
    description: "Busca sucursales de Celesta Bank con su dirección, horario y servicios. No requiere verificación.",
    path: "/api/v1/branches",
    required: [],
    properties: { city: prop("string", "Ciudad que le interesa al cliente. Déjalo vacío para ver todas las sucursales.") },
  },
  {
    name: "create_handoff_case",
    description: "Registra un caso de traspaso en el CRM del banco con un resumen breve antes de transferir la conversación a un agente humano, para que no tenga que volver a preguntar. Úsala justo antes de la transferencia.",
    path: "/api/v1/handoff",
    required: ["reason", "summary"],
    properties: {
      customer_id: prop("string", "Número del cliente verificado, o vacío si no se verificó."),
      reason: prop("string", "Motivo breve del traspaso.", { enum: ["customer_request", "mortgage", "loan", "complaint", "fraud", "dispute", "card_limits", "close_account", "unresolved"] }),
      priority: prop("string", "urgent si hay fraude o tarjeta robada, high para quejas, si no normal.", { enum: ["normal", "high", "urgent"] }),
      summary: prop("string", "Dos o tres frases que resumen qué necesita el cliente y qué se hizo ya en esta conversación."),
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
