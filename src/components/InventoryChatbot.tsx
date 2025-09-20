import { FormEvent, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { InventoryItem } from "@/components/InventoryTable";
import { statusConfig } from "@/components/InventoryTable";
import * as repo from "@/data/dataProvider";
import { askGemini } from "@/lib/geminiClient";

type ChatRole = "assistant" | "user";
type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
};

type InventoryChatbotProps = {
  activeCategory?: string;
};

const MAX_ITEMS_IN_CONTEXT = 40;

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const initialMessage: ChatMessage = {
  id: createId(),
  role: "assistant",
  content:
    "Hi! I am your inventory assistant. Ask about product availability, low stock alerts, category summaries, or overall value. " +
    "If a Gemini API key is configured I will generate richer answers for you.",
};

const formatCurrency = (value: number) =>
  `PHP ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const sanitize = (value: string) => value.replace(/[^a-z0-9\s-]/g, " ");

function findItem(query: string, items: InventoryItem[]): InventoryItem | undefined {
  const rawLower = query.toLowerCase();
  const normalized = sanitize(rawLower);
  let best: { item: InventoryItem; score: number } | undefined;

  for (const item of items) {
    const name = item.name.toLowerCase();
    const sku = item.sku.toLowerCase();

    let score = 0;
    if (rawLower.includes(sku)) score += 5;

    const words = name.split(/\s+/).filter(Boolean);
    const matches = words.filter((word) => normalized.includes(word));
    if (matches.length > 0) {
      score += matches.length / words.length;
    }

    if (normalized.includes(item.category.toLowerCase())) {
      score += 0.25;
    }

    if (score > 0 && (!best || score > best.score)) {
      best = { item, score };
    }
  }

  if (best && best.score >= 0.35) {
    return best.item;
  }
  return undefined;
}

function detectCategory(query: string, categories: string[]): string | undefined {
  const normalized = sanitize(query.toLowerCase());
  let best: { name: string; score: number } | undefined;

  for (const category of categories) {
    const lowered = category.toLowerCase();

    if (normalized.includes(lowered)) {
      const score = lowered.length;
      if (!best || score > best.score) {
        best = { name: category, score };
      }
      continue;
    }

    const words = lowered.split(/\s+/).filter(Boolean);
    const matches = words.filter((word) => normalized.includes(word));
    if (matches.length === words.length && words.length > 0) {
      const score = matches.length;
      if (!best || score > best.score) {
        best = { name: category, score };
      }
    }
  }

  return best?.name;
}

function summarizeItems(items: InventoryItem[]): string {
  if (items.length === 0) return "none";
  return items
    .slice(0, 5)
    .map((item) => `${item.name} (${item.sku}): ${item.stock} units`)
    .join("\n");
}

function buildInventoryContext(items: InventoryItem[]): string {
  if (items.length === 0) {
    return "No inventory items recorded.";
  }

  const totalUnits = items.reduce((sum, item) => sum + item.stock, 0);
  const totalValue = items.reduce((sum, item) => sum + item.value, 0);
  const lowItems = items.filter((item) => item.stock <= item.minStock).length;
  const zeroItems = items.filter((item) => item.stock === 0).length;
  const overstockItems = items.filter((item) => item.stock > item.maxStock).length;

  const headerLines = [
    `Total products: ${items.length}`,
    `Total units on hand: ${totalUnits}`,
    `Estimated inventory value: ${formatCurrency(totalValue)}`,
    `Low / at-minimum items: ${lowItems}`,
    `Out of stock items: ${zeroItems}`,
    `Overstock items: ${overstockItems}`,
  ];

  const rows = items
    .slice(0, MAX_ITEMS_IN_CONTEXT)
    .map((item) => {
      const statusLabel = statusConfig[item.status]?.label ?? item.status;
      return [
        item.name,
        `SKU: ${item.sku}`,
        `Category: ${item.category}`,
        `Stock: ${item.stock}`,
        `Min: ${item.minStock}`,
        `Max: ${item.maxStock}`,
        `Status: ${statusLabel}`,
        `Value: ${formatCurrency(item.value)}`,
        `Updated: ${item.lastUpdated}`,
      ].join(" | ");
    })
    .join("\n");

  if (items.length > MAX_ITEMS_IN_CONTEXT) {
    headerLines.push(`Showing first ${MAX_ITEMS_IN_CONTEXT} of ${items.length} items.`);
  }

  return `${headerLines.join("\n")}\n\nItems:\n${rows}`;
}

function generateResponse(
  rawMessage: string,
  items: InventoryItem[],
  activeCategory?: string,
): string {
  const trimmed = rawMessage.trim();
  if (!trimmed) {
    return "Let me know what you want to check and I will pull the inventory details for you.";
  }

  if (items.length === 0) {
    return "I do not see any inventory yet. Add products first and I can answer questions about them.";
  }

  const lower = trimmed.toLowerCase();
  const categories = Array.from(new Set(items.map((item) => item.category))).sort((a, b) =>
    a.localeCompare(b),
  );

  if (/(^|\s)(hi|hello|hey)\b/.test(lower)) {
    return "Hello! Ask me about stock counts, low stock alerts, or category summaries.";
  }

  if (/help|what can you do|examples/.test(lower)) {
    return [
      "You can ask things like:",
      "- What is the stock for Wireless Headphones Pro?",
      "- Which items are running low?",
      "- List out of stock products.",
      "- Summarize the Electronics category.",
      "- What is the total inventory value?",
    ].join("\n");
  }

  if (/total (inventory|stock)|overall stock|how many units/.test(lower)) {
    const totalUnits = items.reduce((sum, item) => sum + item.stock, 0);
    const totalValue = items.reduce((sum, item) => sum + item.value, 0);
    return `I am tracking ${items.length} products with ${totalUnits} units on hand. Estimated value: ${formatCurrency(totalValue)}.`;
  }

  if (/total value|inventory value|worth/.test(lower)) {
    const totalValue = items.reduce((sum, item) => sum + item.value, 0);
    return `Current inventory is worth about ${formatCurrency(totalValue)}.`;
  }

  if (/low stock|running low|reorder|restock/.test(lower)) {
    const lowItems = items.filter((item) => item.stock <= item.minStock);
    if (lowItems.length === 0) {
      return "Nice work! No items are at or below their minimum stock levels right now.";
    }
    const details = summarizeItems(lowItems);
    const extra =
      lowItems.length > 5 ? `\n...and ${lowItems.length - 5} more item${lowItems.length - 5 === 1 ? "" : "s"}.` : "";
    return `Low stock alerts:\n${details}${extra}`;
  }

  if (/out of stock|sold out|zero stock/.test(lower)) {
    const outItems = items.filter((item) => item.stock === 0);
    if (outItems.length === 0) {
      return "All tracked items currently have at least some units available.";
    }
    const details = summarizeItems(outItems);
    const extra =
      outItems.length > 5 ? `\n...and ${outItems.length - 5} more item${outItems.length - 5 === 1 ? "" : "s"}.` : "";
    return `Out of stock products:\n${details}${extra}`;
  }

  if (/overstock|too much stock|excess stock/.test(lower)) {
    const overstock = items.filter((item) => item.stock > item.maxStock);
    if (overstock.length === 0) {
      return "No items are above their target maximum levels right now.";
    }
    const details = summarizeItems(overstock);
    const extra =
      overstock.length > 5 ? `\n...and ${overstock.length - 5} more item${overstock.length - 5 === 1 ? "" : "s"}.` : "";
    return `Possible overstock situations:\n${details}${extra}`;
  }

  if (/categories|category list|what categories/.test(lower)) {
    return `I currently track these categories: ${categories.join(", ")}.`;
  }

  const requestedCategory =
    detectCategory(lower, categories) ||
    (/this category|current category/.test(lower) && activeCategory ? activeCategory : undefined);

  if (requestedCategory) {
    const categoryItems = items.filter((item) => item.category.toLowerCase() === requestedCategory.toLowerCase());
    const totalUnits = categoryItems.reduce((sum, item) => sum + item.stock, 0);
    const totalValue = categoryItems.reduce((sum, item) => sum + item.value, 0);
    const lowCount = categoryItems.filter((item) => item.stock <= item.minStock).length;
    const zeroCount = categoryItems.filter((item) => item.stock === 0).length;

    const summaryLines = [
      `${requestedCategory} has ${categoryItems.length} product${categoryItems.length === 1 ? "" : "s"}.`,
      `Total units on hand: ${totalUnits}.`,
      `Estimated value: ${formatCurrency(totalValue)}.`,
    ];

    if (lowCount > 0) {
      summaryLines.push(`${lowCount} item${lowCount === 1 ? "" : "s"} need attention (at or below minimum stock).`);
    }

    if (zeroCount > 0) {
      summaryLines.push(`${zeroCount} item${zeroCount === 1 ? "" : "s"} are out of stock.`);
    }

    const topItems = categoryItems
      .slice()
      .sort((a, b) => b.stock - a.stock)
      .slice(0, 3)
      .map((item) => `${item.name}: ${item.stock} units`);

    if (topItems.length > 0) {
      summaryLines.push(`Top movers: ${topItems.join(", ")}.`);
    }

    return summaryLines.join("\n");
  }

  const item = findItem(lower, items);
  if (item) {
    const statusLabel = statusConfig[item.status]?.label ?? item.status;
    const valueInfo = item.value ? ` Estimated on-hand value: ${formatCurrency(item.value)}.` : "";
    let advisory = "";
    if (item.stock === 0) {
      advisory = " This product is out of stock; plan a replenishment.";
    } else if (item.stock <= item.minStock) {
      advisory = " Stock is at or below the minimum target, so consider reordering.";
    } else if (item.stock > item.maxStock) {
      advisory = " Stock is above the preferred maximum; consider reallocating.";
    }

    return (
      `${item.name} (${item.sku}) currently has ${item.stock} units on hand. ` +
      `Status: ${statusLabel}. Min ${item.minStock}, max ${item.maxStock}.${valueInfo}${advisory}`
    ).trim();
  }

  return "I was not able to match that to the inventory. Try asking about a product name, SKU, a category summary, or general totals.";
}

export default function InventoryChatbot({ activeCategory }: InventoryChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const categories = await repo.getCategories();
        if (cancelled) return;
        const fetched = await Promise.all(categories.map((cat) => repo.getItems(cat)));
        if (cancelled) return;
        setItems(fetched.flat());
      } catch (error) {
        console.error("Failed to load inventory for chatbot", error);
        if (!cancelled) setItems([]);
      }
    };

    load();
    const unsubscribe = repo.subscribeToItems(() => {
      if (!cancelled) {
        load();
      }
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const sendMessage = async (text: string) => {
    if (isLoading) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMessage: ChatMessage = { id: createId(), role: "user", content: trimmed };
    const placeholderId = createId();

    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: placeholderId, role: "assistant", content: "Thinking..." },
    ]);
    setIsLoading(true);

    const fallback = generateResponse(trimmed, items, activeCategory);

    try {
      const context = buildInventoryContext(items);
      const response = await askGemini({ prompt: trimmed, context, activeCategory });
      setMessages((prev) =>
        prev.map((message) =>
          message.id === placeholderId ? { ...message, content: response } : message,
        ),
      );
    } catch (error) {
      console.error("Gemini request failed", error);
      const messageText = String((error as Error)?.message || "Gemini request failed");
      const hint = messageText.includes("Gemini API key is not configured")
        ? "\n\n(Set VITE_GEMINI_API_KEY to enable Gemini responses.)"
        : "\n\n(I fell back to the built-in inventory helper because Gemini was unavailable.)";

      setMessages((prev) =>
        prev.map((message) =>
          message.id === placeholderId ? { ...message, content: fallback + hint } : message,
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = input;
    if (!question.trim()) return;
    setInput("");
    void sendMessage(question);
  };

  const suggestions = useMemo(() => {
    const base = [
      "What is the total inventory value?",
      "Which items are running low?",
      "List out of stock products.",
    ];
    if (activeCategory) {
      base.push(`Summarize the ${activeCategory} category.`);
    }
    return base;
  }, [activeCategory]);

  return (
    <Card className="border-muted">
      <CardHeader>
        <CardTitle className="text-heading-md">Inventory Assistant</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ScrollArea className="h-72 pr-3">
          <div className="space-y-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-full rounded-lg px-3 py-2 text-sm ${
                    message.role === "assistant"
                      ? "bg-muted text-muted-foreground"
                      : "bg-primary text-primary-foreground"
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void sendMessage(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about stock levels or categories..."
            disabled={isLoading}
          />
          <Button type="submit" disabled={isLoading || !input.trim()}>Ask</Button>
        </form>
      </CardContent>
    </Card>
  );
}
