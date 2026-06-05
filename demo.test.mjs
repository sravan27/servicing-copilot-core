import { test } from "node:test";
import assert from "node:assert/strict";
import { AuditLog } from "./audit.mjs";
import { canAccessDeal, viewBorrower } from "./access.mjs";
import { generatePayoff } from "./copilot.mjs";

const deal = { id: "D-1001", principalCents: 10_000_000, annualRatePct: 8.99, lenderFeeCents: 25_000, lastAccruedDate: "2026-01-01",
  borrower: { name: "A. Borrower", email: "a@x.com", phone: "555-0100", ssn: "000-00-0000", balanceCents: 10_000_000 } };
const servicer = { id: "u-serv", role: "servicer", dealIds: ["D-1001"] };
const broker = { id: "u-brok", role: "broker", dealIds: ["D-1001"] };
const otherServicer = { id: "u-serv2", role: "servicer", dealIds: ["D-2002"] };
const admin = { id: "u-admin", role: "admin" };

test("money: payoff is exact and the action is audited", () => {
  const audit = new AuditLog();
  const r = generatePayoff(servicer, deal, "2026-01-31", audit, "2026-01-31T10:00:00Z");
  assert.equal(r.interestCents, 73_890);
  assert.equal(r.totalCents, 10_098_890);
  assert.equal(r.totalFormatted, "$100,988.90");
  assert.equal(audit.entries[0].action, "PAYOFF_GENERATED");
});
test("access: PII redacted by role — broker never sees SSN or phone", () => {
  const b = viewBorrower(broker, deal);
  assert.ok(!("ssn" in b) && !("phone" in b));
  assert.equal(viewBorrower(servicer, deal).ssn, "000-00-0000");
});
test("access: no cross-deal leakage, and the denial is recorded", () => {
  assert.equal(canAccessDeal(otherServicer, deal), false);
  assert.throws(() => viewBorrower(otherServicer, deal), /ACCESS DENIED/);
  const audit = new AuditLog();
  assert.throws(() => generatePayoff(otherServicer, deal, "2026-01-31", audit, "2026-01-31T10:00:00Z"), /ACCESS DENIED/);
  assert.equal(audit.entries[0].action, "PAYOFF_DENIED");
});
test("audit: chain verifies, and any tampering is detected", () => {
  const audit = new AuditLog();
  generatePayoff(servicer, deal, "2026-01-31", audit, "2026-01-31T10:00:00Z");
  generatePayoff(admin, deal, "2026-02-28", audit, "2026-02-28T10:00:00Z");
  assert.equal(audit.verify().ok, true);
  audit.entries[0].details.totalCents = 1; // tamper with a past payoff amount
  const v = audit.verify();
  assert.equal(v.ok, false);
  assert.equal(v.brokenAt, 0);
});
