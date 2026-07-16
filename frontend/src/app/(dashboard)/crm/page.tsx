"use client";

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { crmService } from "@/services/crm-service";
import { CRMDashboardData } from "@/types/crm";
import { useAuth } from "@/providers/AuthProvider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Sparkles,
  Users,
  Target,
  FileCheck,
  TrendingUp,
  Brain,
  Calendar,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { animate, motion } from "framer-motion";

export default function CRMDashboardPage() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data, isLoading, error, refetch, isFetching } = useQuery<CRMDashboardData>({
    queryKey: ["crmDashboardMetrics"],
    queryFn: async () => {
      return await crmService.getDashboardStats();
    },
  });

  if (isLoading || !mounted) {
    return (
      <div className="space-y-6 text-left p-2">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((idx) => (
            <Skeleton key={idx} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-[350px] w-full" />
          <Skeleton className="h-[350px] w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-[75vh] flex flex-col items-center justify-center text-center p-4 select-none">
        <AlertTriangle className="h-12 w-12 text-destructive mb-3" />
        <h3 className="text-xl font-bold">Failed to load CRM details</h3>
        <p className="text-sm text-muted-foreground mt-2 max-w-sm">
          Could not sync details with the FastAPI ERP gateway. Verify database and connection parameters.
        </p>
        <Button onClick={() => refetch()} className="mt-4 flex items-center gap-2">
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  // Formatting helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#6366F1", "#14B8A6"];

  return (
    <div className="space-y-8 text-left py-2">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4 select-none">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            CRM Workspace
            <Sparkles className="h-6 w-6 text-primary animate-pulse shrink-0" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time pipeline value, deals closure metrics, and AI sales suggestions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="text-xs h-9 font-semibold gap-1.5"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={isFetching ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
            {isFetching ? "Syncing..." : "Sync Systems"}
          </Button>
          <Link href="/crm/pipeline">
            <Button className="text-xs h-9 font-semibold bg-primary hover:bg-primary/95 text-white flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5" /> Pipeline Board
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI METRICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <Card className="hover:shadow-md transition-all border-l-4 border-primary">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Active Customers</span>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black">{data.total_customers}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Acquired & retained clients</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.05 }}>
          <Card className="hover:shadow-md transition-all border-l-4 border-amber-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Open Leads</span>
              <Target className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black">{data.new_leads}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Awaiting sales outreach actions</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
          <Card className="hover:shadow-md transition-all border-l-4 border-emerald-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pipeline Value</span>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black">
                {data.pipeline_value ? formatCurrency(data.pipeline_value) : "$0"}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Weighted opportunities total value</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.15 }}>
          <Card className="hover:shadow-md transition-all border-l-4 border-purple-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Expected Win Rate</span>
              <FileCheck className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black">{data.win_ratio ? `${data.win_ratio}%` : "0%"}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Average closed-won deal ratio</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* RECHARTS VISUAL METRICS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend Area chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-foreground">Sales Revenue Progression</CardTitle>
            <CardDescription className="text-xs">Continuous metrics covering historical closed transactions values.</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenue_trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSalesRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="month" fontSize={10} stroke="#64748B" tickLine={false} axisLine={false} />
                <YAxis
                  fontSize={10}
                  stroke="#64748B"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val / 1000}k`}
                />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(value), "Closed Revenue"]}
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "8px",
                    color: "var(--color-foreground)",
                  }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={2} fill="url(#colorSalesRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Lead Sources Distribution (Pie Chart) */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-foreground font-sans">Acquisition Lead Sources</CardTitle>
            <CardDescription className="text-xs">Channels performance distributions.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center p-2 relative h-[280px]">
            <div className="h-[180px] w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.lead_sources}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    dataKey="count"
                    nameKey="source"
                    paddingAngle={3}
                  >
                    {data.lead_sources.map((_, idx) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "8px",
                      color: "var(--color-foreground)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-black">
                  {data.lead_sources.reduce((acc, c) => acc + c.count, 0)}
                </span>
                <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Total Leads</span>
              </div>
            </div>
            {/* Small Legend elements */}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-2 max-h-[80px] overflow-y-auto px-2">
              {data.lead_sources.slice(0, 5).map((item, idx) => (
                <div key={item.source} className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-[10px] font-medium text-muted-foreground truncate max-w-[80px]">
                    {item.source}: {item.count}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SALES PIPELINE STAGE FUNNEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-foreground">Pipeline Stages Funnel Analysis</CardTitle>
            <CardDescription className="text-xs">Deal values distribution across active Kanban columns.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.funnel} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="stage" fontSize={10} stroke="#64748B" tickLine={false} axisLine={false} />
                <YAxis
                  fontSize={10}
                  stroke="#64748B"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val / 1000}k`}
                />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(value), "Deals value"]}
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "8px",
                    color: "var(--color-foreground)",
                  }}
                />
                <Bar dataKey="value" name="Value" fill="#6366F1" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* AI SALES INTELLIGENCE ASSISTANT */}
        <Card className="flex flex-col border border-primary/20 bg-primary/5 shadow-sm relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 h-44 w-44 rounded-full bg-primary/10 blur-2xl pointer-events-none" />
          <CardHeader className="pb-2 border-b border-border/80">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <Brain className="h-4.5 w-4.5 animate-pulse" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-foreground">AI Sales Analytics</CardTitle>
                <CardDescription className="text-[10px]">Real-time telemetry and risk calculations</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 flex-1 flex flex-col justify-between gap-4">
            {/* Sales Health Score Gauge */}
            <div className="flex items-center gap-4 bg-card/60 p-3 rounded-lg border border-border/60">
              <div className="h-16 w-16 relative flex items-center justify-center shrink-0">
                <svg className="h-full w-full transform -rotate-90">
                  <circle cx="32" cy="32" r="26" stroke="var(--color-border)" strokeWidth="4" fill="transparent" />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    stroke="#10B981"
                    strokeWidth="5"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 26}
                    strokeDashoffset={2 * Math.PI * 26 * (1 - (data.ai_insights?.health_score || 82) / 100)}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-sm font-black">{data.ai_insights?.health_score || 82}%</span>
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-foreground">Pipeline Health Score</div>
                <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                  Calculated based on leads response velocity and opportunities closure conversions ratio.
                </div>
              </div>
            </div>

            {/* Next Best Actions List */}
            <div className="space-y-2 mt-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Prioritized Next Actions</div>
              <div className="space-y-2">
                {data.ai_insights?.next_best_actions?.slice(0, 2).map((act, index) => (
                  <div key={index} className="bg-card border border-border p-2.5 rounded-lg text-left flex flex-col gap-1 hover:border-primary/50 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-foreground leading-tight">{act.title}</span>
                      <Link href={act.associated_link} className="text-[10px] font-bold text-primary flex items-center gap-0.5 shrink-0 hover:underline">
                        Go <ArrowRight className="h-2.5 w-2.5" />
                      </Link>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">{act.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Risk Warnings */}
            <div className="space-y-1 bg-destructive/10 border border-destructive/20 p-2.5 rounded-lg text-left">
              <div className="flex items-center gap-1.5 text-xs font-bold text-destructive">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Risks Alerts</span>
              </div>
              <ul className="text-[9px] text-destructive leading-relaxed list-disc list-inside mt-0.5 space-y-0.5">
                {data.ai_insights?.risk_alerts?.slice(0, 2).map((r, i) => (
                  <li key={i}>{r.message}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
