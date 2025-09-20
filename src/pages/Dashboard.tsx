import { Package, TrendingUp, AlertTriangle, DollarSign, Bot } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { AIInsightCard } from "@/components/AIInsightCard";
import InventoryManager from "@/components/InventoryManager";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import * as repo from "@/data/dataProvider";
import { getTodaySalesTotals, subscribeToItems, subscribeToSales } from "@/data/dataProvider";
import { formatPHP } from "@/lib/utils";
import SalesSummaryCard from "@/components/SalesSummaryCard";

export default function Dashboard() {
  const [{ totalProducts, lowStock, inventoryValue }, setMetrics] = useState({
    totalProducts: 0,
    lowStock: 0,
    inventoryValue: 0,
  });
  const [todaySalesValue, setTodaySalesValue] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      const cats = await repo.getCategories();
      const all = (await Promise.all(cats.map((c) => repo.getItems(c)))).flat();
      if (cancelled) return;
      setMetrics({
        totalProducts: all.length,
        lowStock: all.filter((i) => i.stock > 0 && i.stock < i.minStock).length,
        inventoryValue: all.reduce((sum, i) => sum + i.value, 0),
      });
      const s = await getTodaySalesTotals();
      if (!cancelled) setTodaySalesValue(s.value);
    };
    refresh();
    const offItems = subscribeToItems(refresh);
    const offSales = subscribeToSales(refresh);
    return () => {
      cancelled = true;
      offItems?.();
      offSales?.();
    };
  }, []);

  return (
    <div className="flex-1 space-y-8 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display-md font-bold">Dashboard</h1>
          <p className="text-body-lg text-muted-foreground mt-2">
            Welcome back! Here's what's happening with your inventory.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" className="flex items-center space-x-2">
            <Bot className="w-4 h-4" />
            <span>AI Analyze</span>
          </Button>
          <Button className="flex items-center space-x-2 professional-gradient">
            <TrendingUp className="w-4 h-4" />
            <span>Generate Report</span>
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Products"
          value={String(totalProducts)}
          change=""
          changeType="neutral"
          icon={Package}
          description="current count across categories"
        />
        <MetricCard
          title="Low Stock Alerts"
          value={String(lowStock)}
          change=""
          changeType="neutral"
          icon={AlertTriangle}
          description="items need restocking"
        />
        <MetricCard
          title="Inventory Value"
          value={formatPHP(inventoryValue)}
          change=""
          changeType="neutral"
          icon={DollarSign}
          description="total asset value"
        />
        <MetricCard
          title="Today's Sales"
          value={formatPHP(todaySalesValue)}
          change=""
          changeType="neutral"
          icon={TrendingUp}
          description="sales recorded today"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Inventory Table - spans 2 columns */}
        <div className="lg:col-span-2">
          <InventoryManager />
        </div>

        {/* AI Insights */}
        <div className="lg:col-span-1 space-y-6">
          <SalesSummaryCard />
          <AIInsightCard />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-primary/5 to-accent/5 rounded-xl p-6 border border-primary/10">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-heading-md font-semibold">Quick Actions</h3>
            <p className="text-body-md text-muted-foreground mt-1">
              Common tasks to manage your inventory efficiently
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline">Add Product</Button>
            <Button variant="outline">Create Purchase Order</Button>
            <Button className="ai-gradient">
              <Bot className="w-4 h-4 mr-2" />
              AI Forecast
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
