# Celesta Bank virtual agent: what to load into XCALLY Virtual Agent

XCALLY Virtual AI Agent (the platform at `xcally.ennuvia.com`) is an LLM agent, not a classic
intent classifier. An agent is built from:

- a **prompt** and a **first message** (Agents > agent > Agent configuration);
- **documents** in the knowledge base (Documents: files, URLs or websites, with RAG);
- **tools**: *webhook* tools that call an HTTP endpoint (URL, method, headers, request body properties
  whose values come from the LLM, a fixed value or a dynamic variable), plus *system tools* such as
  end conversation, language detection, transfer to agent / number and BYOA transfer;
- optionally a visual **workflow** with branches, and post-conversation **webhooks**.

So the FAQ "intents" below are loaded as a knowledge document, and each live lookup is a webhook tool
that calls the Celesta Bank mock API (`../bank-api`).

```
agent/system-prompt.md          prompt, first message, settings, demo customers
knowledge-base/faq.json         source: 26 FAQ intents with phrasings, answers, linked tool
knowledge-base/celesta-bank-faq.md   generated: upload this to Documents
knowledge-base/celesta-bank-faq.csv  generated: same content as a table (review / other tools)
tools/*.json                    generated: 9 webhook tools, for the tool editor's JSON mode
build.js                        regenerates the .md, .csv and tools/*.json
```

## Regenerate for your API URL

The tool files point to `https://celesta-bank-api.onrender.com`. If your Render service has
another URL or you set another API key:

```bash
node xcally-va/build.js https://<your-service>.onrender.com <your-api-key>
```

## Load it (step by step)

1. **Documents** > Add file > `knowledge-base/celesta-bank-faq.md`. Turn on RAG for it.
2. **Tools** > Add tool > Webhook, for each file in `tools/`: switch to *Edit as JSON*, paste the
   file, save. (Or fill the form by hand: name, description, `POST`, URL, header `X-API-Key`, and the
   body properties listed in the file.)
3. **Agents** > Create agent "Celesta Bank - Stella". Paste prompt and first message from
   `agent/system-prompt.md`. Add the document and the 9 tools. Enable the system tools
   *End conversation* and *Language detection*, and the transfer tool chosen for the handoff
   (see the conversation flow design).
4. **Widget**: set it to text only, copy the embed code and paste it in `index.html` between the
   widget markers.
5. Before the demo, open the API's live console (`https://<your-service>.onrender.com/`) to wake
   it up and keep it on screen while you chat.

Field names in `tools/*.json` follow what the XCALLY VA tool editor itself sends
(`type: "webhook"`, `api_schema.request_body_schema`, `value_type: "llm_prompt"`, …). If the JSON
editor refuses a file, create the tool with the form instead: the content is the same.
