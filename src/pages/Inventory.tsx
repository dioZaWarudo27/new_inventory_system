import { useEffect, useState } from "react";
import InventoryManager from "@/components/InventoryManager";
import SalesTable from "@/components/SalesTable";
import InventoryChatbot from "@/components/InventoryChatbot";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import * as repo from "@/data/dataProvider";
import { subscribeToCategories } from "@/data/dataProvider";

const SALES_TODAY_LABEL = "Sales Today";

export default function InventoryPage() {
  const [categories, setCategories] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>("General");
  const [newCat, setNewCat] = useState("");
  const isSalesToday = selected === SALES_TODAY_LABEL;

  useEffect(() => {
    let cancelled = false;
    repo.getCategories().then((cats) => {
      if (cancelled) return;
      // Inject virtual Sales Today category at the start
      const withVirtual = [SALES_TODAY_LABEL, ...cats];
      setCategories(withVirtual);
      if (!withVirtual.includes(selected)) setSelected("General");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Realtime categories updates (Supabase). No-op on Dexie
  useEffect(() => {
    const off = subscribeToCategories(async () => {
      const cats = await repo.getCategories();
      const withVirtual = [SALES_TODAY_LABEL, ...cats];
      setCategories(withVirtual);
      if (!withVirtual.includes(selected)) setSelected("General");
    });
    return () => off?.();
  }, [selected]);

  const onAddCategory = async () => {
    await repo.addCategory(newCat);
    const next = await repo.getCategories();
    setCategories([SALES_TODAY_LABEL, ...next]);
    if (newCat.trim()) setSelected(newCat.trim());
    setNewCat("");
  };

  const onRemoveCategory = async (name: string) => {
    await repo.removeCategory(name);
    const next = await repo.getCategories();
    const withVirtual = [SALES_TODAY_LABEL, ...next];
    setCategories(withVirtual);
    if (!withVirtual.includes(selected)) setSelected("General");
  };

  return (
    <div className="flex-1 space-y-8 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display-md font-bold">Inventory</h1>
          <p className="text-body-lg text-muted-foreground mt-2">Manage products by category profiles.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-heading-md">Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {categories.map((cat) => (
              <div
                key={cat}
                className={`px-3 py-1.5 rounded-md border cursor-pointer ${
                  selected === cat ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
                onClick={() => setSelected(cat)}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{cat}</span>
                  {cat !== "General" && cat !== SALES_TODAY_LABEL && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCategory(cat);
                      }}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder="New category name"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              className="max-w-xs"
            />
            <Button onClick={onAddCategory}>Add Category</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-8 items-start lg:grid-cols-[2fr_1fr]">
        <div className="space-y-8">
          {isSalesToday ? <SalesTable /> : <InventoryManager category={selected} />}
        </div>
        <InventoryChatbot activeCategory={isSalesToday ? undefined : selected} />
      </div>
    </div>
  );
}
