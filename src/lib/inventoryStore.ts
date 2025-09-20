import type { InventoryItem } from "@/components/InventoryTable";

const CATEGORIES_KEY = "inventoryCategories";
const DEFAULT_CATEGORY = "General";

const itemsKey = (category: string) => `inventoryItems:${category}`;

export function getCategories(): string[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  const defaults = [DEFAULT_CATEGORY];
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(defaults));
  return defaults;
}

export function addCategory(name: string): string[] {
  const trimmed = name.trim();
  if (!trimmed) return getCategories();
  const current = getCategories();
  if (!current.includes(trimmed)) {
    const next = [...current, trimmed];
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(next));
    // initialize items storage
    localStorage.setItem(itemsKey(trimmed), JSON.stringify([]));
    return next;
  }
  return current;
}

export function removeCategory(name: string): string[] {
  const current = getCategories();
  const next = current.filter((c) => c !== name);
  if (next.length === 0) next.push(DEFAULT_CATEGORY);
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(next));
  try {
    localStorage.removeItem(itemsKey(name));
  } catch {}
  return next;
}

export function getItems(category: string): InventoryItem[] {
  try {
    const raw = localStorage.getItem(itemsKey(category));
    if (raw) return JSON.parse(raw) as InventoryItem[];
  } catch {}
  return [];
}

export function setItems(category: string, items: InventoryItem[]) {
  try {
    localStorage.setItem(itemsKey(category), JSON.stringify(items));
  } catch {}
}

export type Status = InventoryItem["status"];

export function computeStatus(stock: number, minStock: number, maxStock: number): Status {
  if (stock <= 0) return "out-of-stock";
  if (stock < minStock) return "low-stock";
  if (stock > maxStock) return "overstocked";
  return "in-stock";
}

export function ensureDefaults() {
  // Ensure categories key exists
  getCategories();
}

