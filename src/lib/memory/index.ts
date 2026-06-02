import { LocalStorageMemoryStore } from "./local-store";
import type { MemoryStore } from "./types";

export type { MemoryItem, MemoryInput, MemoryKind, MemoryStore } from "./types";
export { LocalStorageMemoryStore } from "./local-store";

/**
 * The app-wide memory store. Today this is browser `localStorage`; to migrate to
 * a database later, swap this single binding for a DB-backed `MemoryStore`
 * implementation — no other file needs to change.
 */
export const memoryStore: MemoryStore = new LocalStorageMemoryStore();
