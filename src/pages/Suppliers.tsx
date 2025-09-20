import { FormEvent, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import * as repo from "@/data/dataProvider";
import type { SupplierItemRecord, SupplierRecord } from "@/data/db";
import type { InventoryItem } from "@/components/InventoryTable";
import { formatPHP } from "@/lib/utils";
import { computeStatus } from "@/lib/inventoryStore";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Plus, ShoppingBag, Trash2, Warehouse } from "lucide-react";

const itemSchema = z.object({
  productName: z.string().min(1, "Product name is required"),
  productImage: z
    .string()
    .min(1, "Image URL is required")
    .url("Enter a valid image URL"),
  basePrice: z
    .coerce.number({ invalid_type_error: "Base price is required" })
    .min(0, "Price must be zero or higher"),
  quantity: z
    .coerce.number({ invalid_type_error: "Quantity is required" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1"),
  serialCode: z.string().min(1, "Serial code is required"),
});

const inventorySchema = z
  .object({
    category: z.string().optional(),
    newCategory: z.string().optional(),
    sku: z.string().min(1, "SKU is required"),
    stock: z
      .coerce.number({ invalid_type_error: "Stock is required" })
      .int("Stock must be a whole number")
      .min(0, "Stock cannot be negative"),
    minStock: z
      .coerce.number({ invalid_type_error: "Minimum stock is required" })
      .int("Minimum stock must be a whole number")
      .min(0, "Minimum stock cannot be negative"),
    maxStock: z
      .coerce.number({ invalid_type_error: "Maximum stock is required" })
      .int("Maximum stock must be a whole number")
      .min(1, "Maximum stock must be at least 1"),
    price: z
      .coerce.number({ invalid_type_error: "Unit price is required" })
      .min(0, "Unit price cannot be negative"),
  })
  .superRefine((values, ctx) => {
    if (!values.newCategory?.trim() && !values.category?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["category"],
        message: "Select a category or provide a new one",
      });
    }
    if (values.maxStock < values.minStock) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxStock"],
        message: "Maximum stock must be greater than or equal to minimum stock",
      });
    }
    if (values.stock > values.maxStock) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stock"],
        message: "On-hand stock cannot exceed the maximum stock",
      });
    }
  });

export type SupplierItemFormValues = z.infer<typeof itemSchema>;
export type InventoryFormValues = z.infer<typeof inventorySchema>;

function makeInventoryId() {
  const globalCrypto = typeof globalThis !== "undefined" ? (globalThis as any).crypto : undefined;
  if (globalCrypto && typeof globalCrypto.randomUUID === "function") {
    return globalCrypto.randomUUID();
  }
  return `inv-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function SuppliersPage() {
  const { toast } = useToast();
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [items, setItems] = useState<SupplierItemRecord[]>([]);
  const [newSupplierName, setNewSupplierName] = useState("");
  const [addingSupplier, setAddingSupplier] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [inventorySourceItem, setInventorySourceItem] = useState<SupplierItemRecord | null>(null);

  const itemForm = useForm<SupplierItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      productName: "",
      productImage: "",
      basePrice: 0,
      quantity: 1,
      serialCode: "",
    },
  });

  const inventoryForm = useForm<InventoryFormValues>({
    resolver: zodResolver(inventorySchema),
    defaultValues: {
      category: "",
      newCategory: "",
      sku: "",
      stock: 0,
      minStock: 0,
      maxStock: 1,
      price: 0,
    },
  });

  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === selectedSupplierId) ?? null,
    [suppliers, selectedSupplierId],
  );

  const totalValue = useMemo(
    () => items.reduce((sum, item) => sum + item.basePrice * item.quantity, 0),
    [items],
  );

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [list, categoryList] = await Promise.all([repo.getSuppliers(), repo.getCategories()]);
      if (cancelled) return;
      setSuppliers(list);
      setCategories(categoryList);
      setSelectedSupplierId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev;
        return list.length ? list[0].id : null;
      });
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setInventoryDialogOpen(false);
    setInventorySourceItem(null);
    inventoryForm.reset();
    if (!selectedSupplierId) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const loadItems = async () => {
      const list = await repo.getSupplierItems(selectedSupplierId);
      if (!cancelled) setItems(list);
    };
    loadItems();
    return () => {
      cancelled = true;
    };
  }, [selectedSupplierId]);

  const handleAddSupplier = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newSupplierName.trim()) return;
    try {
      setAddingSupplier(true);
      const created = await repo.addSupplier(newSupplierName);
      setNewSupplierName("");
      const list = await repo.getSuppliers();
      setSuppliers(list);
      setSelectedSupplierId(created.id);
      toast({ title: "Supplier added", description: "You can now record purchased items for this supplier." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to add supplier";
      toast({ variant: "destructive", title: "Add supplier failed", description: message });
    } finally {
      setAddingSupplier(false);
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    const supplier = suppliers.find((s) => s.id === id);
    if (!supplier) return;
    const ok = window.confirm(`Delete supplier ${supplier.name}? This will remove all associated items.`);
    if (!ok) return;
    try {
      await repo.removeSupplier(id);
      const list = await repo.getSuppliers();
      setSuppliers(list);
      setSelectedSupplierId((prev) => {
        if (prev && prev !== id && list.some((s) => s.id === prev)) return prev;
        return list.length ? list[0].id : null;
      });
      toast({ title: "Supplier removed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to delete supplier";
      toast({ variant: "destructive", title: "Remove supplier failed", description: message });
    }
  };

  const handleAddItem = async (values: SupplierItemFormValues) => {
    if (!selectedSupplierId) return;
    try {
      await repo.addSupplierItem({
        supplierId: selectedSupplierId,
        productName: values.productName.trim(),
        productImage: values.productImage.trim(),
        basePrice: values.basePrice,
        quantity: values.quantity,
        serialCode: values.serialCode.trim(),
      });
      const list = await repo.getSupplierItems(selectedSupplierId);
      setItems(list);
      setItemDialogOpen(false);
      itemForm.reset();
      toast({ title: "Item recorded", description: "The purchase has been added to this supplier." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to add item";
      toast({ variant: "destructive", title: "Add item failed", description: message });
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!selectedSupplierId) return;
    try {
      await repo.deleteSupplierItem(id);
      const list = await repo.getSupplierItems(selectedSupplierId);
      setItems(list);
      toast({ title: "Supplier item removed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to delete item";
      toast({ variant: "destructive", title: "Remove item failed", description: message });
    }
  };

  const openInventoryDialog = (item: SupplierItemRecord) => {
    const defaultMin = Math.min(item.quantity, Math.max(1, Math.ceil(item.quantity / 2)));
    const defaultMax = Math.max(item.quantity, defaultMin);
    setInventorySourceItem(item);
    setInventoryDialogOpen(true);
    inventoryForm.reset({
      category: "",
      newCategory: "",
      sku: item.serialCode,
      stock: item.quantity,
      minStock: defaultMin,
      maxStock: defaultMax,
      price: Number(item.basePrice.toFixed(2)),
    });
  };

  const handleMoveToInventory = async (values: InventoryFormValues) => {
    if (!inventorySourceItem) return;
    try {
      const trimmedNew = values.newCategory?.trim() ?? "";
      const existingSelection = values.category?.trim() ?? "";
      let targetCategory = trimmedNew || existingSelection || "General";
      const currentCategories = await repo.getCategories();
      let resolvedCategory = currentCategories.find((c) => c.toLowerCase() === targetCategory.toLowerCase());
      if (!resolvedCategory) {
        await repo.addCategory(targetCategory);
        const updated = await repo.getCategories();
        setCategories(updated);
        resolvedCategory = updated.find((c) => c.toLowerCase() === targetCategory.toLowerCase()) ?? targetCategory;
      }
      const stock = values.stock;
      const minStock = Math.min(values.minStock, values.maxStock);
      const maxStock = Math.max(values.maxStock, minStock);
      const price = values.price;
      const inventoryItem: InventoryItem = {
        id: makeInventoryId(),
        name: inventorySourceItem.productName,
        sku: values.sku.trim(),
        category: resolvedCategory,
        stock,
        minStock,
        maxStock,
        status: computeStatus(stock, minStock, maxStock),
        lastUpdated: new Date().toISOString().slice(0, 10),
        value: Number((price * stock).toFixed(2)),
      };
      await repo.addItem(inventoryItem);
      toast({
        title: "Added to inventory",
        description: `${inventoryItem.name} is now tracked under ${inventoryItem.category}.`,
      });
      inventoryForm.reset();
      setInventoryDialogOpen(false);
      setInventorySourceItem(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to move item to inventory";
      toast({ variant: "destructive", title: "Move failed", description: message });
    }
  };

  return (
    <div className="flex-1 space-y-8 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display-md font-bold">Suppliers</h1>
          <p className="text-body-lg text-muted-foreground mt-2">Track purchases by supplier and promote stock directly into inventory.</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="text-heading-md">Supplier Directory</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="flex gap-2" onSubmit={handleAddSupplier}>
              <Input
                placeholder="New supplier name"
                value={newSupplierName}
                onChange={(event) => setNewSupplierName(event.target.value)}
              />
              <Button type="submit" disabled={addingSupplier || !newSupplierName.trim()}>
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            </form>
            <ScrollArea className="mt-4 h-[420px] pr-2">
              <div className="space-y-2">
                {suppliers.map((supplier) => {
                  const active = supplier.id === selectedSupplierId;
                  return (
                    <div
                      key={supplier.id}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 transition-colors ${
                        active ? "border-primary bg-primary/10" : "hover:border-primary/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedSupplierId(supplier.id)}
                        className="flex flex-1 items-center gap-2 text-left"
                      >
                        <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                        <span className="text-body-md font-medium">{supplier.name}</span>
                      </button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteSupplier(supplier.id)}
                        aria-label={`Remove ${supplier.name}`}
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  );
                })}
                {!suppliers.length && (
                  <div className="text-body-sm text-muted-foreground border rounded-lg px-3 py-6 text-center">
                    Add your first supplier to get started.
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-heading-md">Purchased Items</CardTitle>
              <p className="text-body-sm text-muted-foreground">{
                selectedSupplier ? `Items recorded under ${selectedSupplier.name}` : 'Select a supplier to view items.'
              }</p>
            </div>
            <div className="flex items-center gap-2">
              <Dialog open={itemDialogOpen} onOpenChange={(open) => { setItemDialogOpen(open); if (!open) itemForm.reset(); }}>
                <DialogTrigger asChild>
                  <Button disabled={!selectedSupplierId} size="sm">
                    <Plus className="h-4 w-4 mr-1" /> Add Item
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Record purchased item</DialogTitle>
                    <DialogDescription>Capture product details and landed cost from this supplier.</DialogDescription>
                  </DialogHeader>
                  <Form {...itemForm}>
                    <form className="space-y-4" onSubmit={itemForm.handleSubmit(handleAddItem)}>
                      <FormField
                        control={itemForm.control}
                        name="productName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Product name</FormLabel>
                            <FormControl>
                              <Input placeholder='e.g. 14" LED Monitor' {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={itemForm.control}
                        name="productImage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Image URL</FormLabel>
                            <FormControl>
                              <Input placeholder="https://..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          control={itemForm.control}
                          name="basePrice"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Base price</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" min="0" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={itemForm.control}
                          name="quantity"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl>
                                <Input type="number" min="1" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={itemForm.control}
                        name="serialCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Serial / SKU</FormLabel>
                            <FormControl>
                              <Input placeholder="Serial or SKU code" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <DialogFooter>
                        <Button type="submit" disabled={itemForm.formState.isSubmitting}>
                          Save item
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <Dialog open={inventoryDialogOpen} onOpenChange={(open) => { setInventoryDialogOpen(open); if (!open) { setInventorySourceItem(null); inventoryForm.reset(); } }}>
            <DialogContent className="max-w-xl">
                  <DialogHeader>
                    <DialogTitle>Move item to inventory</DialogTitle>
                    <DialogDescription>Complete the inventory details before tracking this purchase in stock.</DialogDescription>
                  </DialogHeader>
                  <Form {...inventoryForm}>
                    <form className="space-y-4" onSubmit={inventoryForm.handleSubmit(handleMoveToInventory)}>
                      <FormField
                        control={inventoryForm.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Existing category</FormLabel>
                            <Select
                              onValueChange={(value) => field.onChange(value === "__none__" ? "" : value)}
                              value={field.value && field.value.length ? field.value : "__none__"}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Choose category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="__none__">No selection</SelectItem>
                                {categories.map((category) => (
                                  <SelectItem key={category} value={category}>
                                    {category}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">Leave on "No selection" if you plan to specify a new category below.</p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={inventoryForm.control}
                        name="newCategory"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>New category</FormLabel>
                            <FormControl>
                              <Input placeholder="Optional new category name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          control={inventoryForm.control}
                          name="sku"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>SKU</FormLabel>
                              <FormControl>
                                <Input placeholder="Stock keeping unit" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={inventoryForm.control}
                          name="price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Unit price (PHP)</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" min="0" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <FormField
                          control={inventoryForm.control}
                          name="stock"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>On-hand stock</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={inventoryForm.control}
                          name="minStock"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Min stock</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={inventoryForm.control}
                          name="maxStock"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Max stock</FormLabel>
                              <FormControl>
                                <Input type="number" min="1" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <DialogFooter>
                        <Button type="submit" disabled={inventoryForm.formState.isSubmitting || !inventorySourceItem}>
                          Add to inventory
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
          </Dialog>
          <CardContent>
            {!selectedSupplier && (
              <div className="text-center text-muted-foreground py-10 border rounded-lg">Select or create a supplier to begin.</div>
            )}
            {selectedSupplier && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Total recorded value</span>
                  <span className="font-medium text-foreground">{formatPHP(totalValue)}</span>
                </div>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead>Product</TableHead>
                        <TableHead className="hidden sm:table-cell">Serial</TableHead>
                        <TableHead className="hidden sm:table-cell">Base price</TableHead>
                        <TableHead className="hidden sm:table-cell text-right">Quantity</TableHead>
                        <TableHead className="text-right">Line total</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <img
                                src={item.productImage}
                                alt={item.productName}
                                className="h-12 w-12 rounded-md object-cover border"
                                onError={(event) => { (event.currentTarget as HTMLImageElement).style.display = "none"; }}
                              />
                              <div>
                                <div className="font-medium">{item.productName}</div>
                                <div className="text-xs text-muted-foreground sm:hidden">Serial: {item.serialCode}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">{item.serialCode}</TableCell>
                          <TableCell className="hidden sm:table-cell">{formatPHP(item.basePrice)}</TableCell>
                          <TableCell className="hidden sm:table-cell text-right">{item.quantity}</TableCell>
                          <TableCell className="text-right">{formatPHP(item.basePrice * item.quantity)}</TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button size="sm" variant="outline" onClick={() => openInventoryDialog(item)} aria-label={`Move ${item.productName} to inventory`}>
                              <Warehouse className="h-4 w-4 mr-1" /> Inventory
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteItem(item.id)}
                              aria-label={`Remove ${item.productName}`}
                            >
                              <Trash2 className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!items.length && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                            No items recorded yet. Use "Add Item" to log your first purchase.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

