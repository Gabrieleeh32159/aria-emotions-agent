/**
 * Aria's long-term memory of the user.
 *
 * The store is intentionally **async** so the current browser-backed
 * implementation (`LocalStorageMemoryStore`) can later be swapped for a
 * database-backed one (e.g. an `ApiMemoryStore` hitting a `/api/memory` route)
 * without touching a single call site. Consumers only ever see this interface.
 */

/** What kind of thing Aria remembered. Drives nothing today; useful for a future UI/DB. */
export type MemoryKind = "fact" | "event" | "preference";

/** A single durable thing Aria knows about the user. */
export interface MemoryItem {
  id: string;
  /** The remembered fact, in natural language ("the user's dog is named Mango"). */
  content: string;
  kind: MemoryKind;
  /** Epoch milliseconds when it was stored. */
  createdAt: number;
}

/** The shape callers provide; id/createdAt are assigned by the store. */
export type MemoryInput = {
  content: string;
  kind?: MemoryKind;
};

/**
 * The persistence boundary. Implementations: `LocalStorageMemoryStore` (now),
 * a DB-backed store (later). Everything is async on purpose so the swap is a
 * one-line change in `src/lib/memory/index.ts`.
 */
export interface MemoryStore {
  /** All remembered items, oldest → newest. */
  list(): Promise<MemoryItem[]>;
  /** Persist a new memory and return the stored item. */
  add(input: MemoryInput): Promise<MemoryItem>;
  /** Forget a single item by id. */
  remove(id: string): Promise<void>;
  /** Forget everything. */
  clear(): Promise<void>;
}
