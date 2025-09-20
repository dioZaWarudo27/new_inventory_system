import { supabase } from "@/data/supabaseClient";

export type Sale = {
  id: string;
  productId: string;
  category: string;
  qty: number;
  unitPrice: number;
  dateISO: string;
};

type DbSale = {
  id: string;
  productid: string;
  category: string;
  qty: number;
  unitprice: number;
  dateiso: string;
};

function toDb(s: Sale): DbSale {
  return {
    id: s.id,
    productid: s.productId,
    category: s.category,
    qty: s.qty,
    unitprice: s.unitPrice,
    dateiso: s.dateISO,
  };
}

function fromDb(r: DbSale): Sale {
  return {
    id: r.id,
    productId: r.productid,
    category: r.category,
    qty: r.qty,
    unitPrice: r.unitprice,
    dateISO: r.dateiso,
  };
}

export async function addSale(sale: Sale) {
  const { error } = await supabase.from("sales").insert(toDb(sale));
  if (error) throw error;
}

export async function getSalesForDate(isoDate: string): Promise<Sale[]> {
  const { data, error } = await supabase
    .from("sales")
    .select("id, productid, category, qty, unitprice, dateiso")
    .eq("dateiso", isoDate);
  if (error) throw error;
  return (data ?? []).map(fromDb);
}

export async function getSalesBetween(startISO: string, endISO: string): Promise<Sale[]> {
  const { data, error } = await supabase
    .from("sales")
    .select("id, productid, category, qty, unitprice, dateiso")
    .gte("dateiso", startISO)
    .lte("dateiso", endISO);
  if (error) throw error;
  return (data ?? []).map(fromDb);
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
  const day = dt.getDay();
  const diff = (day + 6) % 7;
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
    case "today": start = startOfToday(now); break;
    case "week": start = startOfWeek(now); break;
    case "month": start = startOfMonth(now); break;
    case "year": start = startOfYear(now); break;
    default: start = startOfToday(now);
  }
  const startISO = start.toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("sales")
    .select("id, productid, category, qty, unitprice, dateiso")
    .gte("dateiso", startISO);
  if (error) throw error;
  const list = (data ?? []).map(fromDb) as Sale[];
  const value = list.reduce((sum, s) => sum + s.unitPrice * s.qty, 0);
  const units = list.reduce((sum, s) => sum + s.qty, 0);
  return { value, units };
}

export async function updateSale(id: string, patch: Partial<Sale>) {
  const mapped: any = {};
  if (patch.productId !== undefined) mapped.productid = patch.productId;
  if (patch.category !== undefined) mapped.category = patch.category;
  if (patch.qty !== undefined) mapped.qty = patch.qty;
  if (patch.unitPrice !== undefined) mapped.unitprice = patch.unitPrice;
  if (patch.dateISO !== undefined) mapped.dateiso = patch.dateISO;
  const { error } = await supabase.from("sales").update(mapped).eq("id", id);
  if (error) throw error;
}

export async function deleteSale(id: string) {
  const { error } = await supabase.from("sales").delete().eq("id", id);
  if (error) throw error;
}
