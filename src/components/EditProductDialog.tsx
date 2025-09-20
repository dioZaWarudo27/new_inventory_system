import { useMemo, useState } from "react";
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
import type { InventoryItem } from "@/components/InventoryTable";

const schema = z.object({
  stock: z.coerce.number().int().min(0, "Stock must be >= 0"),
  minStock: z.coerce.number().int().min(0, "Min stock must be >= 0"),
  maxStock: z.coerce.number().int().min(0, "Max stock must be >= 0"),
  unitPrice: z.coerce.number().min(0, "Unit price must be >= 0").optional(),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  item: InventoryItem;
  onUpdate: (updated: InventoryItem) => void;
};

export default function EditProductDialog({ item, onUpdate }: Props) {
  const [open, setOpen] = useState(false);
  const hasUnitPrice = item.stock > 0;
  const inferredUnitPrice = useMemo(() => (item.stock > 0 ? item.value / item.stock : undefined), [item.stock, item.value]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      stock: item.stock,
      minStock: item.minStock,
      maxStock: item.maxStock,
      unitPrice: inferredUnitPrice,
    },
  });

  const onSubmit = (values: FormValues) => {
    const unitPrice = values.unitPrice ?? inferredUnitPrice ?? 0;
    const next: InventoryItem = {
      ...item,
      stock: values.stock,
      minStock: values.minStock,
      maxStock: values.maxStock,
      value: Number((unitPrice * values.stock).toFixed(2)),
    };
    onUpdate(next);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">Edit</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>Adjust stock and thresholds. {hasUnitPrice ? "Unit price is inferred from current value." : "Provide unit price to compute value."}</DialogDescription>
        </DialogHeader>
        <div className="text-sm text-muted-foreground mb-2">
          {item.name} • {item.sku} • {item.category}
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="stock"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Stock</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="minStock"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Min Stock</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="maxStock"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Stock</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!hasUnitPrice && (
              <FormField
                control={form.control}
                name="unitPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit Price (₱)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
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

