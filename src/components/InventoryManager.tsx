import { useEffect, useMemo, useState } from "react";
import { InventoryItem, InventoryTable } from "@/components/InventoryTable";
import AddProductDialog, { ProductFormValues } from "@/components/AddProductDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { computeStatus } from "@/lib/inventoryStore";
import * as repo from "@/data/dataProvider";
import { formatPHP } from "@/lib/utils";
import RecordSaleDialog from "@/components/RecordSaleDialog";
import RecordDailySalesDialog from "@/components/RecordDailySalesDialog";

function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type Props = { category?: string };

export default function InventoryManager({ category = "General" }: Props) {
  const [items, setItemsState] = useState<InventoryItem[]>([]);

  const refreshItems = async () => {
    if (category.toLowerCase() === "general") {
      const cats = await repo.getCategories();
      const all = (await Promise.all(cats.map((c) => repo.getItems(c)))).flat();
      setItemsState(all);
    } else {
      const list = await repo.getItems(category);
      setItemsState(list);
    }
  };

  // Load items for the selected category (General shows all categories)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (category.toLowerCase() === "general") {
        const cats = await repo.getCategories();
        const all = (await Promise.all(cats.map((c) => repo.getItems(c)))).flat();
        if (!cancelled) setItemsState(all);
      } else {
        const list = await repo.getItems(category);
        if (!cancelled) setItemsState(list);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [category]);

  // Realtime: refetch when items change (Supabase only; no-op on Dexie)
  useEffect(() => {
    const unsubscribe = repo.subscribeToItems(refreshItems);
    return () => unsubscribe();
  }, [category]);

  // Persist when items change
  // Dexie persists via repo.add/update/delete; no direct effect needed.

  const totalValue = useMemo(() => items.reduce((sum, it) => sum + it.value, 0), [items]);

  const handleAdd = (values: ProductFormValues) => {
    const { name, sku, category: productCategory, price, stock, minStock, maxStock } = values;
    const resolveTarget = (async () => {
      const categories = await repo.getCategories();
      // Ensure "General" exists
      if (!categories.includes("General")) {
        try { await repo.addCategory("General"); } catch {}
      }
      const originalTyped = (productCategory ?? "").trim();
      const typed = originalTyped.toLowerCase();
      // If user typed a category name
      if (typed.length > 0) {
        const matched = categories.find((c) => c.toLowerCase() === typed);
        if (matched) return matched; // existing
        // Auto-create new category using user's casing
        try { await repo.addCategory(originalTyped); } catch {}
        return originalTyped;
      }
      // No user-typed category; default to current specific category or General
      if (category.toLowerCase() !== "general") return category;
      return "General";
    })();

    resolveTarget.then(async (targetCategory) => {
      const newItem: InventoryItem = {
        id: genId(),
        name,
        sku,
        category: targetCategory,
        stock,
        minStock,
        maxStock,
        status: computeStatus(stock, minStock, maxStock),
        lastUpdated: new Date().toISOString().slice(0, 10),
        value: Number((price * stock).toFixed(2)),
      };
      await repo.addItem(newItem);
      if (category.toLowerCase() === "general" || targetCategory === category) {
        setItemsState((prev) => [newItem, ...prev]);
      }
    });
  };

  const clearAll = () => {
    // Delete all items in current category in DB and state
    (async () => {
      const curr = await repo.getItems(category);
      await Promise.all(curr.map((it) => repo.deleteItem(it.id)));
      setItemsState([]);
    })();
  };

  return (
    <div className="space-y-4">
      <Card className="border-muted">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-heading-md">Inventory</CardTitle>
          <div className="flex items-center gap-2">
            <AddProductDialog onAdd={handleAdd} />
            <RecordSaleDialog
              category={category}
              items={items}
              onRecorded={() => {
                refreshItems();
              }}
            />
            <RecordDailySalesDialog
              category={category}
              items={items}
              onRecorded={() => {
                refreshItems();
              }}
            />
            <Button variant="outline" onClick={clearAll}>Clear</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-4">Total inventory value: {formatPHP(totalValue)}</div>
          <InventoryTable
            items={items}
            onUpdate={(updated) => {
              (async () => {
                await repo.updateItem(updated.id, updated);
                setItemsState((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
              })();
            }}
            onDelete={(id) => {
              (async () => {
                await repo.deleteItem(id);
                setItemsState((prev) => prev.filter((i) => i.id !== id));
              })();
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
