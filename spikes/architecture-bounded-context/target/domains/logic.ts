// SSOT: Shared Domain Logic container interfaces.
// No properties, no wire primitives, no transport details.
// Every Collection and Set is intrinsically non-empty and must be encapsulated in a named Domain Object.

export interface Collection<T> {
  // Intrinsically non-empty multiset (duplicates permitted); distinct in type from Set<T>.
  fold<R>(visitor: (element: T) => R): R;
}

export interface Set<T> {
  // Intrinsically non-empty distinct container (elements unique); distinct in type from Collection<T>.
  fold<R>(visitor: (element: T) => R): R;
}
