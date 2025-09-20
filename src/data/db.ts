import Dexie, { Table } from "dexie";
import type { InventoryItem } from "@/components/InventoryTable";

export type ItemRecord = InventoryItem; // align with UI type
export type CategoryRecord = { name: string };

export type SaleRecord = {
  id: string;
  productId: string;
  category: string;
  qty: number;
  unitPrice: number; // PHP
  dateISO: string; // YYYY-MM-DD
};

export type SupplierRecord = {
  id: string;
  name: string;
  createdAt: string;
  notes?: string;
};

export type SupplierItemRecord = {
  id: string;
  supplierId: string;
  productName: string;
  productImage: string;
  basePrice: number;
  quantity: number;
  serialCode: string;
  createdAt: string;
};

class AppDB extends Dexie {
  categories!: Table<CategoryRecord, string>;
  items!: Table<ItemRecord, string>;
  sales!: Table<SaleRecord, string>;
  suppliers!: Table<SupplierRecord, string>;
  supplierItems!: Table<SupplierItemRecord, string>;

  constructor() {
    super("invenAI");
    this.version(1).stores({
      categories: "name",
      items: "id, category, name",
      sales: "id, dateISO, category, productId",
    });
    this.version(2).stores({
      categories: "name",
      items: "id, category, name",
      sales: "id, dateISO, category, productId",
      suppliers: "id, name",
      supplierItems: "id, supplierId, productName",
    });
  }
}

export const db = new AppDB();

