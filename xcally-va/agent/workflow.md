# West Telco Celesta Bank: Flujo de Trabajo

Configured on xcally.ennuvia.com, agent **West Telco Celesta Bank**, tab *Flujo de Trabajo*.

```
START
  └─> [Subagente] Recepción y preguntas frecuentes   tools: find_branches, track_card_delivery, get_claim_status
        ├─ llm "Pide datos personales" ─> [Subagente] Verificación de identidad   tools: verify_customer
        │                                   └─ llm "Identidad verificada" ─> [Subagente] Banca personal
        │                                         tools: get_accounts, get_recent_transactions, get_cards,
        │                                                block_card, track_card_delivery, get_claim_status
        │                                         └─ llm "Se despide" ─> [Fin]
        └─ llm "Se despide" ─> [Fin]
```

Every subagent node has **Heredar base de conocimientos** on (it uses the agent's FAQ document) and
**Heredar herramientas personalizadas** off, so each stage only has the tools listed above. That is the
point to show in the demo: personal data tools only exist after the customer is verified.

## How to edit the workflow

- Add a node: click the small dot (handle) at the bottom or side of a node, then pick Subagente,
  Transferir a agente, Transferir a número, Herramienta, Dice or Fin.
- Connect two existing nodes: drag from a handle of one node onto the other node.
- Edit a node: click it, then the blue pencil. Tabs: General (label, objective), Documentos, Herramientas.
- Edit an edge: click its label. Transition type: Ninguno, llm (label + natural-language condition) or
  Expresión (variable, operator, value; the variable list comes from the agent's declared variables).
- Save with **Actualizar Agente** (it asks for version notes).

## Node objectives

- **Recepción y preguntas frecuentes**: greet, find out what the customer needs, answer general questions
  from the knowledge base; without verification it can find branches, track a card with a tracking number
  and check a claim with a claim reference. Personal data requests move to verification.
- **Verificación de identidad**: ask for customer number and 4-digit PIN, call verify_customer, never repeat
  the PIN, retry once, then offer an advisor.
- **Banca personal**: greet the customer by name ({{customer_name}}), use the verified {{customer_id}} with
  the account and card tools, confirm last 4 digits and reason before blocking.

## Pending

- Live-agent handoff (Transferir a agente / BYOA into XCALLY Motion) is added last.
- Before a demo, reset the mock API data (`POST /api/reset` with the API key, or restart the service in Render), because
  blocking a card changes it until the service restarts.
