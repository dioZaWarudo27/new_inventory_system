import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Box,
  Home,
  Package,
  Settings,
  TrendingUp,
  Users,
  Zap,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

const navigationItems = [
  { title: "Dashboard", url: "/", icon: Home },
  { title: "Inventory", url: "/inventory", icon: Package },
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
  { title: "AI Insights", url: "/ai-insights", icon: Bot },
  { title: "Suppliers", url: "/suppliers", icon: Users },
  { title: "Reports", url: "/reports", icon: TrendingUp },
];

const aiFeatures = [
  { title: "Smart Forecasting", url: "/ai/forecasting", icon: Zap },
  { title: "Auto Categorization", url: "/ai/categorization", icon: Box },
];

export function AppSidebar() {
  const { state, toggleSidebar } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path: string) => currentPath === path;
  const isExpanded = navigationItems.some((item) => isActive(item.url));

  const getNavClasses = (active: boolean) =>
    active
      ? "bg-primary text-primary-foreground font-medium"
      : "hover:bg-muted/50 text-foreground/80 hover:text-foreground";

  return (
    <Sidebar className="border-r border-border professional-shadow">
      <SidebarHeader className="border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 professional-gradient rounded-lg flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            {state === "expanded" && (
              <div>
                <h1 className="text-heading-sm font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  InvenAI
                </h1>
                <p className="text-body-sm text-muted-foreground">Smart Inventory</p>
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="w-6 h-6 rounded-md"
          >
            {state === "expanded" ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-4 py-6">
        <SidebarGroup>
          <SidebarGroupLabel className="text-body-sm font-medium text-muted-foreground mb-3">
            Main Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {navigationItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild className="w-full">
                    <NavLink
                      to={item.url}
                      className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${getNavClasses(
                        isActive(item.url)
                      )}`}
                    >
                      <item.icon className="w-5 h-5" />
                      {state === "expanded" && (
                        <span className="text-body-md font-medium">{item.title}</span>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-8">
          <SidebarGroupLabel className="text-body-sm font-medium text-muted-foreground mb-3">
            AI Features
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {aiFeatures.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild className="w-full">
                    <NavLink
                      to={item.url}
                      className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${getNavClasses(
                        isActive(item.url)
                      )}`}
                    >
                      <item.icon className="w-5 h-5" />
                      {state === "expanded" && (
                        <span className="text-body-md font-medium">{item.title}</span>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {state === "expanded" && (
        <div className="border-t border-border p-4">
          <NavLink
            to="/settings"
            className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${getNavClasses(
              isActive("/settings")
            )}`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-body-md font-medium">Settings</span>
          </NavLink>
        </div>
      )}
    </Sidebar>
  );
}