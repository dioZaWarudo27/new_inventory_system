import { db, type SaleRecord } from "@/data/db";

export async function addSale(sale: SaleRecord) {
  await db.sales.put(sale);
}

export async function getSalesForDate(isoDate: string): Promise<SaleRecord[]> {
  return db.sales.where("dateISO").equals(isoDate).toArray();
}

export async function getSalesBetween(startISO: string, endISO: string): Promise<SaleRecord[]> {
  return db.sales.where("dateISO").between(startISO, endISO, true, true).toArray();
}

export async function getTodaySalesTotals(): Promise<{ value: number; units: number }> {
  const today = new Date().toISOString().slice(0, 10);
  const list = await getSalesForDate(today);
  const value = list.reduce((sum, s) => sum + s.unitPrice * s.qty, 0);
  const units = list.reduce((sum, s) => sum + s.qty, 0);
  return { value, units };
}

function startOfToday(d = new Date()) {
  const dt = new Date(d);
  dt.setHours(0, 0, 0, 0);
  return dt;
}

function startOfWeek(d = new Date()) {
  const dt = startOfToday(d);
  const day = dt.getDay(); // 0 Sun .. 6 Sat
  const diff = (day + 6) % 7; // days since Monday
  dt.setDate(dt.getDate() - diff);
  return dt;
}

function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function startOfYear(d = new Date()) {
  return new Date(d.getFullYear(), 0, 1);
}

export type SalesRange = "today" | "week" | "month" | "year";

export async function getTotals(range: SalesRange): Promise<{ value: number; units: number }> {
  let start: Date;
  const now = new Date();
  switch (range) {
    case "today":
      start = startOfToday(now);
      break;
    case "week":
      start = startOfWeek(now);
      break;
    case "month":
      start = startOfMonth(now);
      break;
    case "year":
      start = startOfYear(now);
      break;
    default:
      start = startOfToday(now);
  }
  const startISO = start.toISOString().slice(0, 10);
  // Simple filter by dateISO >= startISO (lexicographic works for YYYY-MM-DD)
  const list = await db.sales.where("dateISO").aboveOrEqual(startISO).toArray();
  const value = list.reduce((sum, s) => sum + s.unitPrice * s.qty, 0);
  const units = list.reduce((sum, s) => sum + s.qty, 0);
  return { value, units };
}

export async function updateSale(id: string, patch: Partial<SaleRecord>) {
  await db.sales.update(id, patch as any);
}

export async function deleteSale(id: string) {
  await db.sales.delete(id);
}

