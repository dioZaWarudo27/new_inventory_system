import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface MetricCardProps {
  title: string;
  value: string;
  change: string;
  changeType: "increase" | "decrease" | "neutral";
  icon: LucideIcon;
  description?: string;
}

export function MetricCard({
  title,
  value,
  change,
  changeType,
  icon: Icon,
  description,
}: MetricCardProps) {
  const changeColors = {
    increase: "text-success",
    decrease: "text-destructive",
    neutral: "text-muted-foreground",
  };

  const changeSymbols = {
    increase: "+",
    decrease: "",
    neutral: "",
  };

  return (
    <Card className="professional-card hover:professional-shadow transition-shadow duration-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-body-md text-muted-foreground font-medium">{title}</p>
            <p className="text-display-sm font-bold mt-1">{value}</p>
            {description && (
              <p className="text-body-sm text-muted-foreground mt-1">{description}</p>
            )}
          </div>
          <div className="flex flex-col items-end space-y-2">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
              <Icon className="w-6 h-6 text-primary" />
            </div>
            <div className={`text-body-sm font-medium ${changeColors[changeType]}`}>
              {changeSymbols[changeType]}
              {change}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}