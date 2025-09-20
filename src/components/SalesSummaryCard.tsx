import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileSpreadsheet } from "lucide-react";
import { formatPHP } from "@/lib/utils";
import * as provider from "@/data/dataProvider";
import { subscribeToSales } from "@/data/dataProvider";
import { useToast } from "@/hooks/use-toast";
import { exportSalesToExcel, type SalesExportRange } from "@/lib/salesExport";

export default function SalesSummaryCard() {
  const [range, setRange] = useState<"today" | "week" | "month" | "year">("today");
  const [{ value, units }, setTotals] = useState({ value: 0, units: 0 });
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    let cancelled = false;
    provider.getTotals(range as any).then((res: any) => {
      if (!cancelled) setTotals(res);
    });
    const off = subscribeToSales(async () => {
      const res = await provider.getTotals(range as any);
      if (!cancelled) setTotals(res as any);
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }, [range]);

  const handleExport = async (scope: SalesExportRange) => {
    setExporting(true);
    try {
      const result = await exportSalesToExcel(scope);
      if (result.created) {
        toast({
          title: "Excel export ready",
          description: `${result.descriptor} saved as ${result.fileName} (${result.recordCount} records, ${formatPHP(result.totalValue)} total).`,
        });
      } else {
        toast({
          title: "Nothing to export",
          description: result.reason,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      toast({
        variant: "destructive",
        title: "Export failed",
        description: message,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card className="professional-card">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:flex-wrap">
        <CardTitle className="text-heading-md">Sales Summary</CardTitle>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-end sm:flex-wrap">
          <Select value={range} onValueChange={(v) => setRange(v as any)} className="w-full sm:w-auto sm:max-w-[8.5rem]">
            <SelectTrigger className="h-9 w-full sm:w-32">
              <SelectValue placeholder="Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
          <div className="w-full sm:w-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 w-full justify-center gap-2 sm:w-auto"
                  disabled={exporting}
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>{exporting ? "Exporting..." : "Export Excel"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Pick a period</DropdownMenuLabel>
                <DropdownMenuItem disabled={exporting} onSelect={() => handleExport("daily")}>
                  Daily (today)
                </DropdownMenuItem>
                <DropdownMenuItem disabled={exporting} onSelect={() => handleExport("monthly")}>
                  Monthly (current)
                </DropdownMenuItem>
                <DropdownMenuItem disabled={exporting} onSelect={() => handleExport("yearly")}>
                  Yearly (current)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="text-body-md text-muted-foreground">Total Sales</div>
          <div className="text-display-sm font-bold">{formatPHP(value)}</div>
          <div className="text-body-sm text-muted-foreground">Units sold: {units}</div>
        </div>
      </CardContent>
    </Card>
  );
}
