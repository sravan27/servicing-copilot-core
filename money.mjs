// Money math, done so it cannot silently lose cents. Integer cents, explicit
// Actual/365-Fixed day-count in UTC, half-up rounding applied once per period.
function roundDivHalfUp(numerator, denominator) {
  const q = numerator / denominator, r = numerator % denominator;
  return 2n * r >= denominator ? q + 1n : q;
}
export function accruedInterestCents(principalCents, annualRatePct, days) {
  if (!Number.isInteger(principalCents) || principalCents < 0) throw new Error("principalCents must be a non-negative integer");
  if (!Number.isInteger(days) || days < 0) throw new Error("days must be a non-negative integer");
  const p = BigInt(principalCents), rateScaled = BigInt(Math.round(annualRatePct * 100)), d = BigInt(days);
  return Number(roundDivHalfUp(p * rateScaled * d, 3650000n));
}
export const perDiemCents = (p, r) => accruedInterestCents(p, r, 1);
export function daysBetween(isoStart, isoEnd) {
  const toUTC = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) throw new Error(`bad ISO date: ${s}`); return Date.UTC(+m[1], +m[2]-1, +m[3]); };
  return Math.round((toUTC(isoEnd) - toUTC(isoStart)) / 86400000);
}
export function payoffStatement({ principalCents, annualRatePct, lenderFeeCents = 0, lastAccruedDate, payoffDate }) {
  const days = daysBetween(lastAccruedDate, payoffDate);
  if (days < 0) throw new Error("payoffDate is before lastAccruedDate");
  const interestCents = accruedInterestCents(principalCents, annualRatePct, days);
  return { days, principalCents, interestCents, lenderFeeCents, totalCents: principalCents + interestCents + lenderFeeCents };
}
export function ltvBps(loanCents, appraisedValueCents) {
  if (!Number.isInteger(appraisedValueCents) || appraisedValueCents <= 0) throw new Error("appraisedValueCents must be a positive integer");
  return Number(roundDivHalfUp(BigInt(loanCents) * 10000n, BigInt(appraisedValueCents)));
}
export function formatCents(c) {
  const a = Math.abs(c);
  return `${c < 0 ? "-" : ""}$${Math.trunc(a/100).toLocaleString("en-US")}.${String(a%100).padStart(2,"0")}`;
}
