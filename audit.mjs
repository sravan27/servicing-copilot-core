import { createHash } from "node:crypto";
const sha = (s) => createHash("sha256").update(s).digest("hex");
// Append-only, tamper-evident audit trail. Each entry is hash-chained to the one
// before it, so mutating any past entry (or reordering) is detected by verify().
export class AuditLog {
  constructor() { this.entries = []; }
  append({ actor, action, dealId = null, details = {}, at }) {
    if (!actor || !action || !at) throw new Error("actor, action, at are required");
    const seq = this.entries.length;
    const prevHash = seq === 0 ? "GENESIS" : this.entries[seq - 1].hash;
    const body = JSON.stringify({ seq, at, actor, action, dealId, details, prevHash });
    const entry = { seq, at, actor, action, dealId, details, prevHash, hash: sha(body) };
    this.entries.push(entry);
    return entry;
  }
  verify() {
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      const prevHash = i === 0 ? "GENESIS" : this.entries[i - 1].hash;
      const body = JSON.stringify({ seq: e.seq, at: e.at, actor: e.actor, action: e.action, dealId: e.dealId, details: e.details, prevHash });
      if (sha(body) !== e.hash || e.prevHash !== prevHash) return { ok: false, brokenAt: i };
    }
    return { ok: true, brokenAt: -1 };
  }
}
