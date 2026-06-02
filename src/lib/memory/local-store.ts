import type { MemoryInput, MemoryItem, MemoryStore } from "./types";

const STORAGE_KEY = "aria:memory:v1";
/** Keep the most recent N memories so the payload sent to the model stays small. */
const MAX_ITEMS = 50;

/**
 * Browser-backed memory using `localStorage`. SSR-safe: every method degrades
 * to a no-op / empty list when `window` is absent, so it can be imported from
 * code that also runs on the server without guarding at the call site.
 *
 * Reads/writes are synchronous under the hood but the API is async to match the
 * `MemoryStore` contract — a future DB-backed store is then a drop-in swap.
 */
export class LocalStorageMemoryStore implements MemoryStore {
  private get available(): boolean {
    return typeof window !== "undefined" && !!window.localStorage;
  }

  private read(): MemoryItem[] {
    if (!this.available) return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isMemoryItem);
    } catch {
      // Corrupt payload — treat as empty rather than crashing the chat.
      return [];
    }
  }

  private write(items: MemoryItem[]): void {
    if (!this.available) return;
    const trimmed = items.slice(-MAX_ITEMS);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Quota or privacy mode — memory silently won't persist. Non-fatal.
    }
  }

  async list(): Promise<MemoryItem[]> {
    return this.read();
  }

  async add(input: MemoryInput): Promise<MemoryItem> {
    const item: MemoryItem = {
      id: makeId(),
      content: input.content.trim(),
      kind: input.kind ?? "fact",
      createdAt: Date.now(),
    };
    const items = this.read();
    items.push(item);
    this.write(items);
    return item;
  }

  async remove(id: string): Promise<void> {
    this.write(this.read().filter((m) => m.id !== id));
  }

  async clear(): Promise<void> {
    if (!this.available) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `mem-${Date.now()}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

function isMemoryItem(value: unknown): value is MemoryItem {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.content === "string" &&
    typeof v.kind === "string" &&
    typeof v.createdAt === "number"
  );
}
