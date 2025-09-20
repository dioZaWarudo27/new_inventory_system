// Chooses between local IndexedDB (Dexie) and Supabase based on env presence
import { hasSupabase, supabase } from "@/data/supabaseClient";
import * as localInventory from "@/data/inventoryRepo";
import * as localSales from "@/data/salesRepo";
import * as remoteInventory from "@/data/supabaseInventoryRepo";
import * as remoteSales from "@/data/supabaseSalesRepo";
import * as suppliersRepo from "@/data/suppliersRepo";

const inv = hasSupabase ? remoteInventory : localInventory;
const sal = hasSupabase ? remoteSales : localSales;
const supp = suppliersRepo;

// Inventory re-exports
export const getCategories = inv.getCategories;
export const addCategory = inv.addCategory;
export const removeCategory = inv.removeCategory;
export const getItems = inv.getItems;
export const addItem = inv.addItem;
export const updateItem = inv.updateItem;
export const deleteItem = inv.deleteItem;

// Sales re-exports
export const addSale = sal.addSale as any;
export const getTodaySalesTotals = sal.getTodaySalesTotals;
export const getTotals = (sal as any).getTotals;
export const getSalesForDate = (sal as any).getSalesForDate;
export const getSalesBetween = (sal as any).getSalesBetween;
// Editing/deleting sales disabled by request to preserve records

// Supplier helpers
export const getSuppliers = supp.getSuppliers;
export const addSupplier = supp.addSupplier;
export const updateSupplier = supp.updateSupplier;
export const removeSupplier = supp.removeSupplier;
export const getSupplierItems = supp.getItemsForSupplier;
export const addSupplierItem = supp.addSupplierItem;
export const updateSupplierItem = supp.updateSupplierItem;
export const deleteSupplierItem = supp.deleteSupplierItem;

// Realtime subscriptions (Supabase only). Returns an unsubscribe function.
export function subscribeToItems(onChange: () => void): () => void {
  if (!hasSupabase) return () => {};
  const channel = supabase
    .channel("realtime-items")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "items" },
      () => onChange(),
    )
    .subscribe();
  return () => {
    try { supabase.removeChannel(channel); } catch {}
  };
}

export function subscribeToSales(onChange: () => void): () => void {
  if (!hasSupabase) return () => {};
  const channel = supabase
    .channel("realtime-sales")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "sales" },
      () => onChange(),
    )
    .subscribe();
  return () => {
    try { supabase.removeChannel(channel); } catch {}
  };
}

export function subscribeToCategories(onChange: () => void): () => void {
  if (!hasSupabase) return () => {};
  const channel = supabase
    .channel("realtime-categories")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "categories" },
      () => onChange(),
    )
    .subscribe();
  return () => {
    try { supabase.removeChannel(channel); } catch {}
  };
}

