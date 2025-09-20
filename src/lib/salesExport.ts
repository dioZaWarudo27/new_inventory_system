import * as XLSX from "xlsx";
import { toLocalISODate } from "@/lib/utils";
import * as repo from "@/data/dataProvider";

type SaleLike = {
  id: string;
  productId: string;
  category: string;
  qty: number;
  unitPrice: number;
  dateISO: string;
};

type ExportResult =
  | {
      created: true;
      fileName: string;
      recordCount: number;
      totalValue: number;
      totalUnits: number;
      descriptor: string;
    }
  | {
      created: false;
      reason: string;
      descriptor: string;
    };

export type SalesExportRange = "daily" | "monthly" | "yearly";

function normalize(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

function computeBounds(range: SalesExportRange, reference = new Date()) {
  const base = normalize(reference);
  let start = base;
  let end = base;
  let descriptor = "";
  let fileName = "";
  let sheetName = "";

  switch (range) {
    case "daily": {
      const iso = toLocalISODate(base);
      descriptor = `Daily sales for ${iso}`;
      fileName = `sales-daily-${iso}.xlsx`;
      sheetName = "Daily Sales";
      break;
    }
    case "monthly": {
      start = new Date(base.getFullYear(), base.getMonth(), 1);
      end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      const segment = `${start.getFullYear()}-${pad(start.getMonth() + 1)}`;
      descriptor = `Monthly sales for ${segment}`;
      fileName = `sales-monthly-${segment}.xlsx`;
      sheetName = "Monthly Sales";
      break;
    }
    case "yearly": {
      start = new Date(base.getFullYear(), 0, 1);
      end = new Date(base.getFullYear(), 11, 31);
      const segment = `${start.getFullYear()}`;
      descriptor = `Yearly sales for ${segment}`;
      fileName = `sales-yearly-${segment}.xlsx`;
      sheetName = "Yearly Sales";
      break;
    }
  }

  return { start, end, descriptor, fileName, sheetName };
}

function buildWorksheetData(
  sales: SaleLike[],
  itemLookup: Map<string, any>,
): { rows: (string | number)[][]; totalUnits: number; totalValue: number } {
  const header = ["Date", "Product Code", "Product Name", "Category", "Quantity", "Unit Price", "Line Total"];
  let totalUnits = 0;
  let totalValue = 0;
  const rows = sales.map((sale) => {
    const product = itemLookup.get(sale.productId);
    const qty = sale.qty;
    const unitPrice = sale.unitPrice;
    const lineTotal = unitPrice * qty;
    totalUnits += qty;
    totalValue += lineTotal;
    return [
      sale.dateISO,
      product?.sku ?? sale.productId,
      product?.name ?? "",
      sale.category,
      qty,
      unitPrice,
      lineTotal,
    ];
  });

  const sheetRows: (string | number)[][] = [
    header,
    ...rows,
    [],
    ["Totals", "", "", "", totalUnits, "", totalValue],
  ];

  return { rows: sheetRows, totalUnits, totalValue };
}

export async function exportSalesToExcel(
  range: SalesExportRange,
  reference = new Date(),
): Promise<ExportResult> {
  const { start, end, descriptor, fileName, sheetName } = computeBounds(range, reference);
  const startISO = toLocalISODate(start);
  const endISO = toLocalISODate(end);
  const sales = (await repo.getSalesBetween(startISO, endISO)) as SaleLike[];
  if (!sales.length) {
    return { created: false, reason: "No sales recorded for this period.", descriptor };
  }

  const categories = await repo.getCategories();
  const items = (await Promise.all(categories.map((category) => repo.getItems(category)))).flat();
  const itemLookup = new Map(items.map((item: any) => [item.id, item]));

  const sortedSales = [...sales].sort((a, b) => {
    const dateDiff = a.dateISO.localeCompare(b.dateISO);
    if (dateDiff !== 0) return dateDiff;
    return (a.productId ?? "").localeCompare(b.productId ?? "");
  });

  const { rows, totalUnits, totalValue } = buildWorksheetData(sortedSales, itemLookup);
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 32 },
    { wch: 18 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, fileName);

  return {
    created: true,
    fileName,
    recordCount: sortedSales.length,
    totalUnits,
    totalValue,
    descriptor,
  };
}
