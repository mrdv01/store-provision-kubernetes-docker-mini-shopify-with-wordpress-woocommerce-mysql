import fs from "fs";
import path from "path";
import { Store } from "../types";

const DB_PATH = path.join(__dirname, "../../stores.json");

function readStores(): Store[] {
  if (!fs.existsSync(DB_PATH)) return [];
  const content = fs.readFileSync(DB_PATH, "utf-8");
  return content ? JSON.parse(content) : [];
}

function writeStores(stores: Store[]) {
  fs.writeFileSync(DB_PATH, JSON.stringify(stores, null, 2));
}

export const storeRepo = {
  getAll(): Store[] {
    return readStores();
  },

  getById(id: string): Store | undefined {
    return readStores().find((s) => s.id === id);
  },

  create(store: Store) {
    const stores = readStores();
    // Idempotency: check if store already exists
    if (stores.find((s) => s.id === store.id)) {
      return;
    }
    stores.push(store);
    writeStores(stores);
  },

  update(id: string, updates: Partial<Store>) {
    const stores = readStores().map((s) =>
      s.id === id ? { ...s, ...updates } : s
    );
    writeStores(stores);
  },

  remove(id: string) {
    const stores = readStores().filter((s) => s.id !== id);
    writeStores(stores);
  },

  addEvent(storeId: string, message: string) {
    const stores = readStores().map((s) => {
      if (s.id === storeId) {
        const events = s.events || [];
        events.push({
          timestamp: new Date().toISOString(),
          message
        });
        return { ...s, events };
      }
      return s;
    });
    writeStores(stores);
  },

  count(): number {
    return readStores().length;
  }
};
