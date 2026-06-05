import { payoffStatement, formatCents } from "./money.mjs";
import { canAccessDeal } from "./access.mjs";
// One servicing-copilot action, tying the three guarantees together:
// access-checked -> money computed correctly -> written to the immutable audit trail.
export function generatePayoff(user, deal, payoffDate, audit, at) {
  if (!canAccessDeal(user, deal)) {
    audit.append({ actor: user.id, action: "PAYOFF_DENIED", dealId: deal.id, details: { reason: "unauthorized" }, at });
    throw new Error(`ACCESS DENIED: ${user.id} not authorized for deal ${deal.id}`);
  }
  const stmt = payoffStatement({ principalCents: deal.principalCents, annualRatePct: deal.annualRatePct,
    lenderFeeCents: deal.lenderFeeCents, lastAccruedDate: deal.lastAccruedDate, payoffDate });
  audit.append({ actor: user.id, action: "PAYOFF_GENERATED", dealId: deal.id, details: { payoffDate, totalCents: stmt.totalCents }, at });
  return { ...stmt, totalFormatted: formatCents(stmt.totalCents) };
}
