import type { InventoryItem } from "@/components/InventoryTable";
import { supabase } from "@/data/supabaseClient";

type DbItem = {
  id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  minstock: number;
  maxstock: number;
  status: string;
  lastupdated: string; // date
  value: number;
};

function toDb(item: InventoryItem): DbItem {
  return {
    id: item.id,
    sku: item.sku,
    name: item.name,
    category: item.category,
    stock: item.stock,
    minstock: item.minStock,
    maxstock: item.maxStock,
    status: item.status,
    lastupdated: item.lastUpdated,
    value: item.value,
  };
}

function fromDb(r: DbItem): InventoryItem {
  return {
    id: r.id,
    sku: r.sku,
    name: r.name,
    category: r.category,
    stock: r.stock,
    minStock: r.minstock,
    maxStock: r.maxstock,
    status: r.status as InventoryItem["status"],
    lastUpdated: r.lastupdated,
    value: r.value,
  };
}

export async function getCategories(): Promise<string[]> {
  const { data, error } = await supabase.from("categories").select("name").order("name");
  if (error) throw error;
  const names = (data ?? []).map((r: any) => r.name as string);
  if (names.length === 0) {
    // seed default category to satisfy FKs
    const { error: upErr } = await supabase.from("categories").upsert({ name: "General" });
    if (upErr) throw upErr;
    return ["General"];
  }
  return names;
}

export async function addCategory(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const { error } = await supabase.from("categories").upsert({ name: trimmed });
  if (error) throw error;
}

export async function removeCategory(name: string) {
  const { error } = await supabase.from("categories").delete().eq("name", name);
  if (error) throw error;
}

export async function getItems(category: string): Promise<InventoryItem[]> {
  const { data, error } = await supabase
    .from("items")
    .select("id, sku, name, category, stock, minstock, maxstock, status, lastupdated, value")
    .eq("category", category)
    .order("lastupdated", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(fromDb);
}

export async function addItem(item: InventoryItem) {
  const { error } = await supabase.from("items").insert(toDb(item));
  if (error) throw error;
}

export async function updateItem(id: string, patch: Partial<InventoryItem>) {
  // Map only provided keys
  const mapped: any = {};
  if (patch.sku !== undefined) mapped.sku = patch.sku;
  if (patch.name !== undefined) mapped.name = patch.name;
  if (patch.category !== undefined) mapped.category = patch.category;
  if (patch.stock !== undefined) mapped.stock = patch.stock;
  if (patch.minStock !== undefined) mapped.minstock = patch.minStock;
  if (patch.maxStock !== undefined) mapped.maxstock = patch.maxStock;
  if (patch.status !== undefined) mapped.status = patch.status;
  if (patch.lastUpdated !== undefined) mapped.lastupdated = patch.lastUpdated;
  if (patch.value !== undefined) mapped.value = patch.value;
  const { error } = await supabase.from("items").update(mapped).eq("id", id);
  if (error) throw error;
}

export async function deleteItem(id: string) {
  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) throw error;
}
