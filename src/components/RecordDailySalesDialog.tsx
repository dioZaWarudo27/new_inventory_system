import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { InventoryItem } from "@/components/InventoryTable";
import * as inventory from "@/data/dataProvider";
import { addSale as addSaleEntry } from "@/data/dataProvider";
import { computeStatus } from "@/lib/inventoryStore";
import { toLocalISODate } from "@/lib/utils";

const lineSchema = z.object({
  productId: z.string().min(1, "Select a product"),
  qty: z.coerce.number().int().min(1, "Min 1"),
  unitPrice: z.coerce.number().min(0, "Unit price >= 0"),
});

const schema = z.object({
  lines: z.array(lineSchema).min(1, "Add at least one line"),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  category: string;
  items: InventoryItem[];
  onRecorded?: () => void;
};

function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function RecordDailySalesDialog({ category, items, onRecorded }: Props) {
  const [open, setOpen] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { lines: [{ productId: "", qty: 1, unitPrice: 0 }] },
  });
  const { fields, append, remove, replace } = useFieldArray({ control: form.control, name: "lines" });

  useEffect(() => {
    // When items change, ensure lines refer to valid items
    const validIds = new Set(items.map((i) => i.id));
    const next = form.getValues("lines").filter((l) => validIds.has(l.productId) || l.productId === "");
    if (next.length === 0) next.push({ productId: "", qty: 1, unitPrice: 0 });
    replace(next as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const submit = async (values: FormValues) => {
    // Validate stock availability first
    for (const line of values.lines) {
      const item = items.find((i) => i.id === line.productId);
      if (!item) { alert("Invalid item in lines"); return; }
      if (line.qty > item.stock) { alert(`Not enough stock for ${item.name}. Available: ${item.stock}`); return; }
    }
    // Apply updates and sales
    const today = toLocalISODate();
    await Promise.all(values.lines.map(async (line) => {
      const item = items.find((i) => i.id === line.productId)!;
      const newStock = item.stock - line.qty;
      const updated: InventoryItem = {
        ...item,
        stock: newStock,
        status: computeStatus(newStock, item.minStock, item.maxStock),
        lastUpdated: today,
        value: Number((line.unitPrice * newStock).toFixed(2)),
      };
      await inventory.updateItem(item.id, updated);
      await addSaleEntry({ id: genId(), productId: item.id, category: item.category, qty: line.qty, unitPrice: line.unitPrice, dateISO: today } as any);
    }));
    setOpen(false);
    onRecorded?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Daily Sales</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record Daily Sales</DialogTitle>
          <DialogDescription>Add multiple sales entries for today. Totals roll into the daily, weekly, monthly, and yearly summaries automatically.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <FormField
                  control={form.control}
                  name={`lines.${index}.productId` as const}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {items.map((i) => (
                            <SelectItem key={i.id} value={i.id} disabled={i.stock <= 0}>
                              {i.name} ({i.sku}) — Stock: {i.stock}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name={`lines.${index}.qty` as const}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qty</FormLabel>
                      <FormControl>
                        <Input type="number" min={1} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name={`lines.${index}.unitPrice` as const}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit Price (₱)</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} step={0.01} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => remove(index)}>Remove</Button>
                </div>
              </div>
            ))}

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => append({ productId: "", qty: 1, unitPrice: 0 })}>Add Line</Button>
              <div className="space-x-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit">Save</Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
