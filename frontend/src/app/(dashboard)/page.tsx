"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/services/api-client";
import { useAuth } from "@/providers/AuthProvider";
import { KPISection } from "@/features/dashboard/KPISection";
import { PerformanceCharts } from "@/features/dashboard/PerformanceCharts";
import { ActivityFeed } from "@/features/dashboard/ActivityFeed";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Sparkles, CalendarDays, RefreshCw, Layers, ArrowUpRight } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();
  
  // Format current Date details
  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["dashboardMetrics"],
    queryFn: async () => {
      const response = await apiClient.get("/dashboard/metrics");
      return response.data;
    },
    refetchInterval: 60 * 1000, // Background updates every 60 seconds
  });

  // Skeletal loading layout mirroring actual dashboard panels
  if (isLoading) {
    return (
      <div className="space-y-6 text-left">
        {/* Header skeleton */}
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
        
        {/* KPIs grid skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {[1, 2, 3, 4, 5].map((idx) => (
            <Skeleton key={idx} className="h-32 w-full" />
          ))}
        </div>

        {/* Charts block skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <Skeleton className="h-[568px] w-full" />
        </div>
      </div>
    );
  }

  // Error boundary view wrapper
  if (error) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="p-4 rounded-full bg-danger/10 text-danger mb-4">
          <RefreshCw className="h-10 w-10 animate-spin" />
        </div>
        <h3 className="text-xl font-bold text-foreground">Operational sync failed</h3>
        <p className="text-sm text-muted-foreground max-w-md mt-2 leading-relaxed">
          NovaERP could not retrieve the business intelligence metrics from the FastAPI gateway database. Check connection strings values.
        </p>
        <Button onClick={() => refetch()} className="font-semibold mt-6 h-10 px-6">
          Retry Sync Operations
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-left">
      {/* 1. Header greeting & quick action buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 select-none pb-4 border-b border-border">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            Welcome back, {user?.name.split(" ")[0]}
            <Sparkles className="h-5 w-5 text-primary animate-pulse shrink-0" />
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5 leading-none">
            <CalendarDays className="h-4 w-4 shrink-0" />
            {formattedDate}
          </p>
        </div>
        
        {/* Quick action controls */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="font-semibold text-xs h-9 px-3 gap-1.5"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={isFetching ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
            {isFetching ? "Syncing..." : "Sync Database"}
          </Button>
          <Button className="font-semibold text-xs h-9 px-4 bg-primary text-white hover:bg-primary/90 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 shrink-0" />
            Action Center
          </Button>
        </div>
      </div>

      {/* 2. KPI Section overview cards */}
      <KPISection kpiData={data} />

      {/* 3. Recharts performance analytics section */}
      <PerformanceCharts
        revenueData={data.revenue_chart}
        attendanceData={data.attendance_chart}
        projectStatusData={data.project_status}
      />

      {/* 4. Bottom ActivityFeed - agenda, tasks checklist and meetings summary */}
      <ActivityFeed
        activities={data.recent_activities}
        meetings={data.upcoming_meetings}
        tasks={data.pending_tasks}
      />
    </div>
  );
}
