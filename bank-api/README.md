# Celesta Bank mock API

A fictional banking backend that the XCALLY Virtual Agent calls over HTTPS, to show that the agent
can work with live data from an outside platform. Plain Node.js, no dependencies, in-memory demo data
(see `data.js`). Celesta Bank and every customer in it are invented.

## Endpoints

Every Virtual Agent tool is a `POST` with a JSON body and the header `X-API-Key: celesta-demo-key`
(change it with the `DEMO_API_KEY` environment variable).

| Endpoint | Body | Needs verification |
|---|---|---|
| `POST /api/v1/verify-customer` | `customer_id`, `pin` | no (this is the verification) |
| `POST /api/v1/accounts` | `customer_id` | yes |
| `POST /api/v1/transactions` | `customer_id`, `account_type`?, `limit`? | yes |
| `POST /api/v1/cards` | `customer_id` | yes |
| `POST /api/v1/cards/block` | `customer_id`, `card_last4`, `reason` | yes |
| `POST /api/v1/card-delivery` | `tracking_number` or `customer_id` | only with `customer_id` |
| `POST /api/v1/claim-status` | `claim_id` or `customer_id` | only with `customer_id` |
| `POST /api/v1/branches` | `city`? | no |
| `POST /api/v1/handoff` | `customer_id`?, `reason`, `priority`?, `summary` | no |

Open, no key needed:

- `GET /` : **live console**. Shows every call the Virtual Agent makes, with request and response.
  Keep it open on a second screen during the demo.
- `GET /health` : health check, also used to wake the service up.
- `GET /api/log` : the same call log as JSON.
- `POST /api/reset` (with the key) : restores the demo data, for example after blocking a card.

A verification lasts one hour. Data and verifications reset when the service restarts.

## Demo customers

| Customer number | PIN | Story |
|---|---|---|
| 1001 | 1234 | Maria Lopez. Two accounts, credit card out for delivery (`CEL-TRK-55821`), open dispute `CLM-20481`. |
| 1002 | 4321 | James Carter. Debit card blocked as lost, replacement shipped (`CEL-TRK-60417`), fraud claim `CLM-20517` refunded. |
| 1003 | 9999 | Ana Silva. Student account with a low balance and an active card you can block live. |

## Run locally

```bash
cd bank-api
npm start            # or: node server.js   (listens on PORT, default 3000)
npm test             # 6 tests with node:test

curl -s localhost:3000/api/v1/verify-customer -H 'X-API-Key: celesta-demo-key' \
  -H 'Content-Type: application/json' -d '{"customer_id":"1001","pin":"1234"}'
```

## Deploy on Render (free)

1. Render dashboard > **New > Web Service**, pick this repository.
2. **Root Directory** `bank-api`, **Runtime** Node, **Build Command** empty,
   **Start Command** `node server.js`, **Instance type** Free, **Health Check Path** `/health`.
3. Optional: add the environment variable `DEMO_API_KEY` with your own key.
4. Create. The URL looks like `https://celesta-bank-api.onrender.com`.

Or use **New > Blueprint**: `render.yaml` at the repo root creates this service and the demo page.

### Warm it up before a demo

Free Render web services go to sleep after 15 minutes without traffic, and the first request then
takes about a minute. The Virtual Agent's tools time out after 20 seconds, so **open
`https://<your-service>.onrender.com/` (the live console) a couple of minutes before the demo**.
The console polls the API every 2 seconds, so the service stays awake while it is open.
