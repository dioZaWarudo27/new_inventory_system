export type Sale = {
  id: string;
  productId: string;
  category: string;
  qty: number;
  unitPrice: number; // in PHP
  dateISO: string; // YYYY-MM-DD
};

const SALES_KEY = "sales";

export function getSales(): Sale[] {
  try {
    const raw = localStorage.getItem(SALES_KEY);
    if (raw) return JSON.parse(raw) as Sale[];
  } catch {}
  return [];
}

export function setSales(sales: Sale[]) {
  try {
    localStorage.setItem(SALES_KEY, JSON.stringify(sales));
  } catch {}
}

export function getSalesForDate(isoDate: string): Sale[] {
  return getSales().filter((s) => s.dateISO === isoDate);
}

export function getTodaySalesTotals(): { value: number; units: number } {
  const today = new Date().toISOString().slice(0, 10);
  const list = getSalesForDate(today);
  const value = list.reduce((sum, s) => sum + s.unitPrice * s.qty, 0);
  const units = list.reduce((sum, s) => sum + s.qty, 0);
  return { value, units };
}

