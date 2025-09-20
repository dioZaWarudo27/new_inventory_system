import { Bot, TrendingUp, AlertTriangle, Lightbulb } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AIInsight {
  id: string;
  type: "prediction" | "alert" | "recommendation" | "insight";
  title: string;
  description: string;
  confidence: number;
  priority: "high" | "medium" | "low";
}

const mockInsights: AIInsight[] = [
  {
    id: "1",
    type: "prediction",
    title: "Stock Depletion Alert",
    description: "Product SKU-2024 will likely run out of stock in 3 days based on current sales velocity.",
    confidence: 94,
    priority: "high",
  },
  {
    id: "2",
    type: "recommendation",
    title: "Reorder Suggestion",
    description: "Consider increasing order quantity for seasonal items by 15% for next month.",
    confidence: 87,
    priority: "medium",
  },
  {
    id: "3",
    type: "insight",
    title: "Demand Pattern",
    description: "Electronics category shows 23% higher demand on weekends compared to weekdays.",
    confidence: 91,
    priority: "low",
  },
];

const typeConfig = {
  prediction: { icon: TrendingUp, color: "bg-primary", label: "Prediction" },
  alert: { icon: AlertTriangle, color: "bg-warning", label: "Alert" },
  recommendation: { icon: Lightbulb, color: "bg-accent", label: "Recommendation" },
  insight: { icon: Bot, color: "bg-success", label: "Insight" },
};

const priorityColors = {
  high: "bg-destructive text-destructive-foreground",
  medium: "bg-warning text-warning-foreground",
  low: "bg-muted text-muted-foreground",
};

export function AIInsightCard() {
  return (
    <Card className="professional-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center space-x-2 text-heading-md">
          <div className="w-8 h-8 ai-gradient rounded-lg flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <span>AI Insights</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {mockInsights.map((insight) => {
          const config = typeConfig[insight.type];
          const IconComponent = config.icon;
          
          return (
            <div
              key={insight.id}
              className="border border-border rounded-lg p-4 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-start space-x-3">
                <div className={`w-8 h-8 ${config.color} rounded-lg flex items-center justify-center`}>
                  <IconComponent className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-body-lg font-medium">{insight.title}</h4>
                    <div className="flex items-center space-x-2">
                      <Badge className={priorityColors[insight.priority]} variant="secondary">
                        {insight.priority}
                      </Badge>
                      <span className="text-body-sm text-muted-foreground">
                        {insight.confidence}% confidence
                      </span>
                    </div>
                  </div>
                  <p className="text-body-md text-muted-foreground">{insight.description}</p>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}