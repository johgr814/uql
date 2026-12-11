/**
 * Minimal, honest PTIME Datalog engine (function-free Horn clauses + stratified negation).
 */
export class DatalogEngine {
  constructor() {
    this.facts = new Map();
  }

  add(rel, ...tuple) {
    if (!this.facts.has(rel)) this.facts.set(rel, new Set());
    const key = JSON.stringify(tuple);
    const set = this.facts.get(rel);
    if (set.has(key)) return false;
    set.add(key);
    return true;
  }

  get(rel) {
    const set = this.facts.get(rel);
    if (!set) return [];
    return [...set].map((k) => JSON.parse(k));
  }

  has(rel, ...tuple) {
    return this.facts.get(rel)?.has(JSON.stringify(tuple)) ?? false;
  }

  fixpoint(rules) {
    let changed = true;
    let iterations = 0;
    while (changed) {
      changed = false;
      iterations++;
      for (const rule of rules) {
        if (rule(this) > 0) changed = true;
      }
      if (iterations > 1000) throw new Error("Datalog fixpoint exceeded safety limit");
    }
    return iterations;
  }
}
