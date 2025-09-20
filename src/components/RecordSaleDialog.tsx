import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import type { InventoryItem } from "@/components/InventoryTable";
import * as inventory from "@/data/dataProvider";
import { addSale as addSaleEntry } from "@/data/dataProvider";
import { computeStatus } from "@/lib/inventoryStore";
import { toLocalISODate } from "@/lib/utils";

const schema = z.object({
  productId: z.string().min(1, "Select a product"),
  qty: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0, "Unit price must be >= 0"),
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

export default function RecordSaleDialog({ category, items, onRecorded }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>("");

  const selectedItem = useMemo(() => items.find((i) => i.id === selected), [items, selected]);
  const inferredUnitPrice = useMemo(() => {
    if (!selectedItem) return 0;
    if (selectedItem.stock > 0) return Number((selectedItem.value / selectedItem.stock).toFixed(2));
    return 0;
  }, [selectedItem]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { productId: "", qty: 1, unitPrice: 0 },
  });

  useEffect(() => {
    form.reset({ productId: selected || "", qty: 1, unitPrice: inferredUnitPrice });
  }, [selected, inferredUnitPrice]);

  const onSubmit = async (values: FormValues) => {
    const item = items.find((i) => i.id === values.productId);
    if (!item) return;
    if (values.qty > item.stock) {
      // simple guard; you can replace with toast
      alert(`Not enough stock. Available: ${item.stock}`);
      return;
    }
    const newStock = item.stock - values.qty;
    const updated: InventoryItem = {
      ...item,
      stock: newStock,
      status: computeStatus(newStock, item.minStock, item.maxStock),
      lastUpdated: new Date().toISOString().slice(0, 10),
      value: Number((values.unitPrice * newStock).toFixed(2)),
    };

    await Promise.all([
      inventory.updateItem(item.id, updated),
      addSaleEntry({
        id: genId(),
        productId: item.id,
        category: item.category,
        qty: values.qty,
        unitPrice: values.unitPrice,
        dateISO: toLocalISODate(),
      } as any),
    ]);

    setOpen(false);
    onRecorded?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Record Sale</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record a Sale</DialogTitle>
          <DialogDescription>Decrease stock and add to today's sales.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="productId"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Product</FormLabel>
                  <Select value={field.value} onValueChange={(v) => { field.onChange(v); setSelected(v); }}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a product" />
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
              name="qty"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantity</FormLabel>
                  <FormControl>
                    <Input type="number" min={1} max={selectedItem?.stock ?? undefined} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unitPrice"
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
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
