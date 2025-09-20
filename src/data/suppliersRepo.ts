import { db, type SupplierItemRecord, type SupplierRecord } from "@/data/db";

function makeId(prefix: string) {
  const globalCrypto = typeof globalThis !== "undefined" ? (globalThis as any).crypto : undefined;
  if (globalCrypto && typeof globalCrypto.randomUUID === "function") {
    return globalCrypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function getSuppliers(): Promise<SupplierRecord[]> {
  const list = await db.suppliers.orderBy("name").toArray();
  return list;
}

export async function addSupplier(name: string, notes?: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Supplier name is required");
  const record: SupplierRecord = {
    id: makeId("supplier"),
    name: trimmed,
    createdAt: new Date().toISOString(),
    notes: notes?.trim() || undefined,
  };
  await db.suppliers.add(record);
  return record;
}

export async function updateSupplier(id: string, patch: Partial<Pick<SupplierRecord, "name" | "notes">>) {
  if (patch.name !== undefined) {
    patch = { ...patch, name: patch.name.trim() };
  }
  await db.suppliers.update(id, patch as Partial<SupplierRecord>);
}

export async function removeSupplier(id: string) {
  await db.transaction("rw", db.suppliers, db.supplierItems, async () => {
    await db.supplierItems.where("supplierId").equals(id).delete();
    await db.suppliers.delete(id);
  });
}

export async function getItemsForSupplier(supplierId: string): Promise<SupplierItemRecord[]> {
  const list = await db.supplierItems.where("supplierId").equals(supplierId).toArray();
  return list.sort((a, b) => a.productName.localeCompare(b.productName));
}

export type SupplierItemInput = {
  supplierId: string;
  productName: string;
  productImage: string;
  basePrice: number;
  quantity: number;
  serialCode: string;
};

export async function addSupplierItem(input: SupplierItemInput) {
  const record: SupplierItemRecord = {
    id: makeId("sup-item"),
    createdAt: new Date().toISOString(),
    ...input,
  };
  await db.supplierItems.add(record);
  return record;
}

export async function updateSupplierItem(id: string, patch: Partial<Omit<SupplierItemRecord, "id" | "supplierId" | "createdAt">>) {
  await db.supplierItems.update(id, patch as Partial<SupplierItemRecord>);
}

export async function deleteSupplierItem(id: string) {
  await db.supplierItems.delete(id);
}

