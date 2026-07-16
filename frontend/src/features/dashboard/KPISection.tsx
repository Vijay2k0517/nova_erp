"use client";

import React from "react";
import { Users, TrendingUp, FolderGit, CheckSquare, Package, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string | number;
  trend: number;
  direction: "up" | "down";
  sparkline: number[];
  icon: React.ComponentType<any>;
}

function MiniSparkline({ data, direction }: { data: number[]; direction: "up" | "down" }) {
  if (data.length === 0) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;
  
  const width = 80;
  const height = 30;
  
  const points = data
    .map((val, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * height + 1; // 1px margin
      return `${x},${y}`;
    })
    .join(" ");

  const color = direction === "up" ? "#10B981" : "#EF4444"; // Success Green vs Danger Red

  return (
    <svg className="overflow-visible" width={width} height={height}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function KPISection({ kpiData }: { kpiData: any }) {
  if (!kpiData) return null;

  const kpis = [
    {
      title: "Total Employees",
      value: kpiData.total_employees.value,
      trend: kpiData.total_employees.trend,
      direction: kpiData.total_employees.trend_direction,
      sparkline: kpiData.total_employees.mini_sparkline,
      icon: Users,
    },
    {
      title: "Financial Sales Revenue",
      value: `$${(kpiData.monthly_revenue.value / 1000).toFixed(1)}k`,
      trend: kpiData.monthly_revenue.trend,
      direction: kpiData.monthly_revenue.trend_direction,
      sparkline: kpiData.monthly_revenue.mini_sparkline,
      icon: TrendingUp,
    },
    {
      title: "Active Projects",
      value: kpiData.active_projects.value,
      trend: kpiData.active_projects.trend,
      direction: kpiData.active_projects.trend_direction,
      sparkline: kpiData.active_projects.mini_sparkline,
      icon: FolderGit,
    },
    {
      title: "Attendance Rate",
      value: `${kpiData.attendance_rate.value.toFixed(1)}%`,
      trend: kpiData.attendance_rate.trend,
      direction: kpiData.attendance_rate.trend_direction,
      sparkline: kpiData.attendance_rate.mini_sparkline,
      icon: CheckSquare,
    },
    {
      title: "Inventory SKUs",
      value: kpiData.inventory_skus.value,
      trend: kpiData.inventory_skus.trend,
      direction: kpiData.inventory_skus.trend_direction,
      sparkline: kpiData.inventory_skus.mini_sparkline,
      icon: Package,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
      {kpis.map((kpi) => (
        <Card key={kpi.title} className="hover:translate-y-[-2px] hover:shadow-md transition-all">
          <CardContent className="p-6 flex flex-col gap-4">
            {/* Title & Icon Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider text-left select-none">
                {kpi.title}
              </span>
              <div className="p-2 rounded-md bg-muted text-muted-foreground">
                <kpi.icon className="h-4.5 w-4.5" />
              </div>
            </div>

            {/* Total Metric Values */}
            <div className="flex items-baseline justify-between select-none">
              <span className="text-2xl font-bold text-foreground tracking-tight">
                {kpi.value}
              </span>
              <div className={cn(
                "flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded-full select-none",
                kpi.direction === "up" 
                  ? "bg-success/10 text-success" 
                  : "bg-danger/10 text-danger"
              )}>
                {kpi.direction === "up" ? (
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 shrink-0" />
                )}
                {kpi.trend}%
              </div>
            </div>

            {/* Sparkline analytics divider */}
            <div className="flex items-center justify-between border-t border-border pt-4 mt-2">
              <span className="text-[10px] text-muted-foreground select-none">Trend 30-day</span>
              <MiniSparkline data={kpi.sparkline} direction={kpi.direction as "up" | "down"} />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
