import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPHP } from "@/lib/utils";
import * as repo from "@/data/dataProvider";
import { subscribeToSales } from "@/data/dataProvider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";

type SaleRow = {
  id: string;
  dateISO: string;
  productId: string;
  productName?: string;
  sku?: string;
  category: string;
  qty: number;
  unitPrice: number;
};

function toLocalISO(date: Date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function SalesTable() {
  const [rows, setRows] = useState<SaleRow[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const totalValue = useMemo(() => rows.reduce((s, r) => s + r.qty * r.unitPrice, 0), [rows]);
  const units = useMemo(() => rows.reduce((s, r) => s + r.qty, 0), [rows]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const iso = toLocalISO(selectedDate);
      const sales = await repo.getSalesForDate(iso);
      // Build product lookup
      const cats = await repo.getCategories();
      const items = (await Promise.all(cats.map((c) => repo.getItems(c)))).flat();
      const map = new Map(items.map((i: any) => [i.id, i]));
      const enriched: SaleRow[] = sales.map((s: any) => {
        const it = map.get(s.productId);
        return {
          id: s.id,
          dateISO: s.dateISO,
          productId: s.productId,
          productName: it?.name,
          sku: it?.sku,
          category: s.category,
          qty: s.qty,
          unitPrice: s.unitPrice,
        };
      });
      if (!cancelled) setRows(enriched);
    };
    load();
    const off = subscribeToSales(load);
    return () => {
      cancelled = true;
      off?.();
    };
  }, [selectedDate]);

  return (
    <Card className="professional-card">
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-heading-md">Sales by Day</CardTitle>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-[220px] justify-start">
              {format(selectedDate, "PPP")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="p-0" align="end">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d) => d && setSelectedDate(d)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </CardHeader>
      <CardContent>
        <div className="text-sm text-muted-foreground mb-3">
          {`Units: ${units} • Total: ${formatPHP(totalValue)}`}
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold">Product Code</TableHead>
                <TableHead className="font-semibold">Product Name</TableHead>
                <TableHead className="font-semibold">Category</TableHead>
                <TableHead className="font-semibold text-right">Qty</TableHead>
                <TableHead className="font-semibold text-right">Unit Price</TableHead>
                <TableHead className="font-semibold text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.dateISO}</TableCell>
                  <TableCell className="font-mono">{r.sku ?? r.productId}</TableCell>
                  <TableCell>{r.productName ?? "(unknown)"}</TableCell>
                  <TableCell>{r.category}</TableCell>
                  <TableCell className="text-right">{r.qty}</TableCell>
                  <TableCell className="text-right">{formatPHP(r.unitPrice)}</TableCell>
                  <TableCell className="text-right">{formatPHP(r.unitPrice * r.qty)}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No sales recorded today.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
