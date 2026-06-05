// Role-scoped access to borrower PII, scoped per deal. No cross-deal leakage.
const PII_BY_ROLE = {
  admin:    ["name", "email", "phone", "ssn", "balanceCents"],
  servicer: ["name", "email", "phone", "ssn", "balanceCents"],
  broker:   ["name", "email", "balanceCents"], // brokers never see phone/ssn
  viewer:   ["name"],
};
export function canAccessDeal(user, deal) {
  if (user.role === "admin") return true;
  return Array.isArray(user.dealIds) && user.dealIds.includes(deal.id);
}
export function viewBorrower(user, deal) {
  if (!canAccessDeal(user, deal)) throw new Error(`ACCESS DENIED: ${user.id} (${user.role}) not authorized for deal ${deal.id}`);
  const allowed = PII_BY_ROLE[user.role] || [];
  const out = {};
  for (const f of allowed) if (f in deal.borrower) out[f] = deal.borrower[f];
  return out;
}
