// Demo data for the fictional "Celesta Bank". Everything here is made up.
// Dates are computed relative to "now" so the demo always looks fresh.

const DAY = 24 * 60 * 60 * 1000;
const iso = (offsetDays) => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);

function buildData() {
  const customers = {
    "C-1001": {
      customer_id: "C-1001",
      pin: "1234",
      first_name: "Maria",
      last_name: "Lopez",
      segment: "Premier",
      phone: "+1 555 0101",
      email: "maria.lopez@example.com",
    },
    "C-1002": {
      customer_id: "C-1002",
      pin: "4321",
      first_name: "James",
      last_name: "Carter",
      segment: "Everyday",
      phone: "+1 555 0102",
      email: "james.carter@example.com",
    },
    "C-1003": {
      customer_id: "C-1003",
      pin: "9999",
      first_name: "Ana",
      last_name: "Silva",
      segment: "Student",
      phone: "+1 555 0103",
      email: "ana.silva@example.com",
    },
  };

  const accounts = [
    { account_id: "ACC-1001-CHK", customer_id: "C-1001", type: "checking", nickname: "Everyday Checking", last4: "4821", currency: "USD", available_balance: 3245.18, current_balance: 3310.18, status: "active" },
    { account_id: "ACC-1001-SAV", customer_id: "C-1001", type: "savings", nickname: "High-Yield Savings", last4: "7730", currency: "USD", available_balance: 18750.0, current_balance: 18750.0, interest_rate_apy: 3.9, status: "active" },
    { account_id: "ACC-1002-CHK", customer_id: "C-1002", type: "checking", nickname: "Everyday Checking", last4: "1190", currency: "USD", available_balance: 842.6, current_balance: 842.6, status: "active" },
    { account_id: "ACC-1003-CHK", customer_id: "C-1003", type: "checking", nickname: "Student Checking", last4: "5512", currency: "USD", available_balance: 61.35, current_balance: 96.35, status: "active" },
    { account_id: "ACC-1003-SAV", customer_id: "C-1003", type: "savings", nickname: "Goal Saver", last4: "5520", currency: "USD", available_balance: 420.0, current_balance: 420.0, interest_rate_apy: 3.9, status: "active" },
  ];

  const transactions = [
    { id: "T-9001", account_id: "ACC-1001-CHK", date: iso(0), description: "Blue Fern Coffee", category: "Dining", amount: -6.45, status: "pending" },
    { id: "T-9002", account_id: "ACC-1001-CHK", date: iso(-1), description: "Payroll - Orion Labs", category: "Income", amount: 2850.0, status: "posted" },
    { id: "T-9003", account_id: "ACC-1001-CHK", date: iso(-2), description: "CityPower Utilities", category: "Bills", amount: -112.3, status: "posted" },
    { id: "T-9004", account_id: "ACC-1001-CHK", date: iso(-3), description: "StreamMax Subscription", category: "Entertainment", amount: -15.99, status: "posted" },
    { id: "T-9005", account_id: "ACC-1001-CHK", date: iso(-4), description: "GreenCart Grocery", category: "Groceries", amount: -87.42, status: "posted" },
    { id: "T-9006", account_id: "ACC-1001-CHK", date: iso(-6), description: "Online Store *TechHub", category: "Shopping", amount: -249.99, status: "posted", disputed: true },
    { id: "T-9007", account_id: "ACC-1001-SAV", date: iso(-10), description: "Transfer from Checking", category: "Transfer", amount: 500.0, status: "posted" },
    { id: "T-9101", account_id: "ACC-1002-CHK", date: iso(0), description: "Metro Transit", category: "Transport", amount: -2.75, status: "pending" },
    { id: "T-9102", account_id: "ACC-1002-CHK", date: iso(-1), description: "Unknown Merchant LX-77", category: "Shopping", amount: -399.0, status: "posted", disputed: true },
    { id: "T-9103", account_id: "ACC-1002-CHK", date: iso(-3), description: "Payroll - Harbor Logistics", category: "Income", amount: 1980.0, status: "posted" },
    { id: "T-9104", account_id: "ACC-1002-CHK", date: iso(-5), description: "Rent - Elm Street Apts", category: "Housing", amount: -1200.0, status: "posted" },
    { id: "T-9201", account_id: "ACC-1003-CHK", date: iso(0), description: "Campus Bookstore", category: "Education", amount: -35.0, status: "pending" },
    { id: "T-9202", account_id: "ACC-1003-CHK", date: iso(-2), description: "Pizza Corner", category: "Dining", amount: -18.5, status: "posted" },
    { id: "T-9203", account_id: "ACC-1003-CHK", date: iso(-4), description: "Transfer from Parent", category: "Transfer", amount: 150.0, status: "posted" },
  ];

  const cards = [
    { card_id: "CRD-1001-D", customer_id: "C-1001", type: "debit", network: "Visa", last4: "4821", status: "active", linked_account_id: "ACC-1001-CHK", expiry: "09/29", contactless: true, daily_limit: 2000 },
    { card_id: "CRD-1001-C", customer_id: "C-1001", type: "credit", network: "Mastercard", product: "Celesta Platinum", last4: "6604", status: "in_delivery", credit_limit: 8000, current_balance: 0, expiry: "11/31", tracking_number: "CEL-TRK-55821" },
    { card_id: "CRD-1002-D", customer_id: "C-1002", type: "debit", network: "Visa", last4: "1190", status: "blocked", block_reason: "reported_lost", blocked_on: iso(-1), linked_account_id: "ACC-1002-CHK", expiry: "04/28" },
    { card_id: "CRD-1002-R", customer_id: "C-1002", type: "debit", network: "Visa", last4: "3357", status: "in_delivery", replaces_card_id: "CRD-1002-D", linked_account_id: "ACC-1002-CHK", expiry: "12/31", tracking_number: "CEL-TRK-60417" },
    { card_id: "CRD-1003-D", customer_id: "C-1003", type: "debit", network: "Visa", last4: "5512", status: "active", linked_account_id: "ACC-1003-CHK", expiry: "06/30", contactless: true, daily_limit: 500 },
  ];

  const deliveries = {
    "CEL-TRK-55821": {
      tracking_number: "CEL-TRK-55821", card_id: "CRD-1001-C", customer_id: "C-1001", carrier: "SwiftPost Courier",
      status: "out_for_delivery", estimated_delivery: iso(0), shipping_address: "221 Maple Ave, Springfield",
      events: [
        { date: iso(-3), status: "card_produced", location: "Celesta Card Center" },
        { date: iso(-2), status: "shipped", location: "Celesta Card Center" },
        { date: iso(-1), status: "in_transit", location: "Springfield Hub" },
        { date: iso(0), status: "out_for_delivery", location: "Springfield" },
      ],
    },
    "CEL-TRK-60417": {
      tracking_number: "CEL-TRK-60417", card_id: "CRD-1002-R", customer_id: "C-1002", carrier: "SwiftPost Courier",
      status: "shipped", estimated_delivery: iso(3), shipping_address: "48 Elm Street, Apt 5B, Riverton",
      events: [
        { date: iso(-1), status: "card_produced", location: "Celesta Card Center" },
        { date: iso(0), status: "shipped", location: "Celesta Card Center" },
      ],
    },
  };

  const claims = {
    "CLM-20481": {
      claim_id: "CLM-20481", customer_id: "C-1001", type: "card_dispute", transaction_id: "T-9006",
      merchant: "Online Store *TechHub", amount: 249.99, opened_on: iso(-5), status: "under_review",
      provisional_credit: true, next_step: "The merchant has 10 business days to respond.", expected_resolution: iso(9),
    },
    "CLM-20517": {
      claim_id: "CLM-20517", customer_id: "C-1002", type: "fraud", transaction_id: "T-9102",
      merchant: "Unknown Merchant LX-77", amount: 399.0, opened_on: iso(-1), status: "resolved_refunded",
      refund_date: iso(0), next_step: "The refund is on the account. No action needed.",
    },
  };

  const branches = [
    { branch_id: "BR-01", name: "Celesta Downtown", city: "Springfield", address: "100 Main Street", phone: "+1 555 0200", hours: "Mon-Fri 9:00-17:00, Sat 9:00-13:00", services: ["tellers", "advisors", "safe deposit", "ATM 24/7"] },
    { branch_id: "BR-02", name: "Celesta Riverside", city: "Riverton", address: "12 River Road", phone: "+1 555 0201", hours: "Mon-Fri 9:00-17:00", services: ["tellers", "advisors", "ATM 24/7"] },
    { branch_id: "BR-03", name: "Celesta Campus", city: "Springfield", address: "5 University Plaza", phone: "+1 555 0202", hours: "Mon-Fri 10:00-16:00", services: ["advisors", "ATM 24/7"] },
  ];

  return { customers, accounts, transactions, cards, deliveries, claims, branches };
}

module.exports = { buildData };
