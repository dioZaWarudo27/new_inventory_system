import { db, type ItemRecord, type CategoryRecord } from "@/data/db";

export async function getCategories(): Promise<string[]> {
  const list = await db.categories.orderBy("name").toArray();
  if (list.length === 0) {
    // seed default category on first run
    await db.categories.put({ name: "General" });
    return ["General"];
  }
  return list.map((c) => c.name);
}

export async function addCategory(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  await db.categories.put({ name: trimmed } satisfies CategoryRecord);
}

export async function removeCategory(name: string) {
  await db.transaction("rw", db.categories, db.items, async () => {
    await db.categories.delete(name);
    await db.items.where("category").equals(name).delete();
    const remaining = await db.categories.count();
    if (remaining === 0) {
      await db.categories.put({ name: "General" });
    }
  });
}

export async function getItems(category: string): Promise<ItemRecord[]> {
  return db.items.where("category").equals(category).toArray();
}

export async function addItem(item: ItemRecord) {
  await db.items.put(item);
}

export async function updateItem(id: string, patch: Partial<ItemRecord>) {
  await db.items.update(id, patch);
}

export async function deleteItem(id: string) {
  await db.items.delete(id);
}

