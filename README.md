# xcally_va
Demo environment for the XCALLY Virtual Agent solution.

A single static web page (plain HTML, CSS and JavaScript, no build step) that hosts the
XCALLY Virtual Agent chat widget so prospects can try it live. The agent plays **Stella**, the
assistant of **Celesta Bank**, a fictional bank: it answers FAQs from a knowledge base, calls a mock
banking API for live lookups (balance, transactions, cards, card delivery, claims) and hands off to a
live agent.

```
bank-api/           Celesta Bank mock API (Node, no dependencies) + live call console  -> see bank-api/README.md
xcally-va/          what to load into XCALLY VA: prompt, knowledge base, webhook tools -> see xcally-va/README.md
index.html          the demo page (the widget snippet goes here)
assets/styles.css   styles
assets/main.js      small enhancements (copy-to-clipboard prompts, footer year)
assets/xcally-logo.svg  XCALLY logo (favicon, header, mock chat avatar)
render.yaml         optional Render Blueprint (demo page + mock API)
```

## Where to paste the XCALLY widget snippet

Open `index.html` and scroll to the bottom. Right before `</body>` there is a large
comment block titled **PASTE THE XCALLY VIRTUAL AGENT WIDGET SNIPPET BELOW**, followed by:

```html
<!-- ===== XCALLY WIDGET SNIPPET: START ===== -->

<!-- ===== XCALLY WIDGET SNIPPET: END ===== -->
```

Paste the embed code from XCALLY between those two markers, exactly as XCALLY provides it.
Commit and push; Render redeploys automatically.

If the widget is served from your XCALLY server, add the Render URL of this site
(for example `https://xcally-va-demo.onrender.com`) to that server's allowed origins / domains,
otherwise the widget may refuse to load.

## Preview locally

No install needed. From the repo folder run any static server, for example:

```bash
python3 -m http.server 8080
```

then open http://localhost:8080. (Opening `index.html` directly also works, but some widgets
only load over `http://` or `https://`.)

## Deploy to Render (free Static Site)

1. In the [Render dashboard](https://dashboard.render.com/), click **New > Static Site**.
2. Connect GitHub and pick the `xcally_va` repository and the `main` branch.
3. Use these settings:
   - **Build Command:** leave empty (no build step)
   - **Publish Directory:** `.` (the repository root)
4. Click **Create Static Site**. Render gives you a URL like `https://<name>.onrender.com`.

Every push to `main` triggers a new deploy.

Alternatively, use **New > Blueprint** and select this repository; Render reads `render.yaml`
and creates the same Static Site.
