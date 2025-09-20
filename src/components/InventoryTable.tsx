import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, AlertCircle, CheckCircle } from "lucide-react";
import { formatPHP } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import EditProductDialog from "@/components/EditProductDialog";

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  maxStock: number;
  status: "in-stock" | "low-stock" | "out-of-stock" | "overstocked";
  lastUpdated: string;
  value: number; // price * stock
}

export const mockInventory: InventoryItem[] = [
  {
    id: "1",
    sku: "SKU-2024-001",
    name: "Wireless Headphones Pro",
    category: "Electronics",
    stock: 45,
    minStock: 10,
    maxStock: 100,
    status: "in-stock",
    lastUpdated: "2024-01-15",
    value: 1350.00,
  },
  {
    id: "2",
    sku: "SKU-2024-002",
    name: "Smart Fitness Tracker",
    category: "Wearables",
    stock: 8,
    minStock: 15,
    maxStock: 80,
    status: "low-stock",
    lastUpdated: "2024-01-15",
    value: 640.00,
  },
  {
    id: "3",
    sku: "SKU-2024-003",
    name: "Bluetooth Speaker Mini",
    category: "Audio",
    stock: 0,
    minStock: 20,
    maxStock: 120,
    status: "out-of-stock",
    lastUpdated: "2024-01-14",
    value: 0.00,
  },
  {
    id: "4",
    sku: "SKU-2024-004",
    name: "USB-C Cable 3m",
    category: "Accessories",
    stock: 156,
    minStock: 50,
    maxStock: 100,
    status: "overstocked",
    lastUpdated: "2024-01-15",
    value: 936.00,
  },
  {
    id: "5",
    sku: "SKU-2024-005",
    name: "Wireless Mouse",
    category: "Computing",
    stock: 32,
    minStock: 15,
    maxStock: 75,
    status: "in-stock",
    lastUpdated: "2024-01-15",
    value: 960.00,
  },
];

export const statusConfig = {
  "in-stock": {
    icon: CheckCircle,
    color: "bg-success text-success-foreground",
    label: "In Stock",
  },
  "low-stock": {
    icon: AlertCircle,
    color: "bg-warning text-warning-foreground",
    label: "Low Stock",
  },
  "out-of-stock": {
    icon: AlertCircle,
    color: "bg-destructive text-destructive-foreground",
    label: "Out of Stock",
  },
  "overstocked": {
    icon: Package,
    color: "bg-accent text-accent-foreground",
    label: "Overstocked",
  },
};

type InventoryTableProps = {
  items?: InventoryItem[];
  onDelete?: (id: string) => void;
  onUpdate?: (item: InventoryItem) => void;
};

export function InventoryTable({ items, onDelete, onUpdate }: InventoryTableProps) {
  const data = items ?? [];
  return (
    <Card className="professional-card">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2 text-heading-md">
          <Package className="w-5 h-5 text-primary" />
          <span>Recent Inventory</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="font-semibold">Product Code</TableHead>
                <TableHead className="font-semibold">Product Name</TableHead>
                <TableHead className="font-semibold">Category</TableHead>
                <TableHead className="font-semibold">Stock</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold text-right">Value</TableHead>
                <TableHead className="font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item) => {
                const statusInfo = statusConfig[item.status];
                const StatusIcon = statusInfo.icon;
                
                return (
                  <TableRow key={item.id} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-body-md font-medium">
                      {item.sku}
                    </TableCell>
                    <TableCell className="text-body-md font-medium">
                      {item.name}
                    </TableCell>
                    <TableCell className="text-body-md text-muted-foreground">
                      {item.category}
                    </TableCell>
                    <TableCell className="text-body-md">
                      <span className="font-medium">{item.stock}</span>
                      <span className="text-muted-foreground ml-1">
                        / {item.maxStock}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge className={statusInfo.color} variant="secondary">
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusInfo.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatPHP(item.value)}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {onUpdate && <EditProductDialog item={item} onUpdate={(updated) => onUpdate(updated)} />}
                      <Button size="sm" variant="outline" onClick={() => onDelete?.(item.id)}>Delete</Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
