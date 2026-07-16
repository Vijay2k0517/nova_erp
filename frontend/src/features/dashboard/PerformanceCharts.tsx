"use client";

import React, { useEffect, useState } from "react";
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
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface ChartsProps {
  revenueData: any[];
  attendanceData: any[];
  projectStatusData: any[];
}

export function PerformanceCharts({
  revenueData,
  attendanceData,
  projectStatusData,
}: ChartsProps) {
  const [mounted, setMounted] = useState(false);

  // Prevent Recharts hydration deviations
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="h-[350px] w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
        <Skeleton className="h-[670px] w-full" />
      </div>
    );
  }

  // Custom tooltips styling formatter
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-card/95 p-3 shadow-lg backdrop-blur-md text-left flex flex-col gap-1.5 select-none">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
          {payload.map((p: any) => (
            <p key={p.name} className="text-sm font-semibold" style={{ color: p.color || p.fill }}>
              {p.name}: {p.name.includes("Revenue") ? `$${p.value.toLocaleString()}` : `${p.value}%`}
            </p>
          ))}
        </div>
      );
    };
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Revenue Financial area chart */}
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader className="text-left pb-2">
            <CardTitle>Sales Revenue Progression</CardTitle>
            <CardDescription>Continuous financial year-over-year revenue analytics.</CardDescription>
          </CardHeader>
          <CardContent className="h-[320px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData.slice(-12)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis
                  dataKey="month"
                  stroke="#64748B"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#64748B"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val / 1000}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Current Revenue"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Attendance Department Bar chart */}
        <Card>
          <CardHeader className="text-left pb-2">
            <CardTitle>Department Attendance Rates</CardTitle>
            <CardDescription>Daily clock-in compliance indicators split by department channels.</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis
                  dataKey="department"
                  stroke="#64748B"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#64748B"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  domain={[80, 100]}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="rate"
                  name="Attendance Compliance"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Projects allocations donut pie chart & brief notifications panel */}
      <Card className="flex flex-col">
        <CardHeader className="text-left">
          <CardTitle>Projects Status Allocation</CardTitle>
          <CardDescription>Total distribution of projects operations.</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="h-[240px] w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={projectStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {projectStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} Projects`, name]}
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "8px",
                    color: "var(--color-foreground)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Inner aggregate Counter */}
            <div className="absolute flex flex-col items-center select-none justify-center">
              <span className="text-3xl font-extrabold tracking-tight">
                {projectStatusData.reduce((acc, curr) => acc + curr.value, 0)}
              </span>
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mt-1">
                Total Projects
              </span>
            </div>
          </div>

          {/* Donut Chart legend indicators details */}
          <div className="w-full grid grid-cols-2 gap-4 mt-6 px-4">
            {projectStatusData.map((item) => (
              <div key={item.name} className="flex flex-col items-start gap-1 p-2 rounded-md hover:bg-muted/50 transition-colors select-none text-left">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-semibold text-muted-foreground truncate">{item.name}</span>
                </div>
                <span className="text-lg font-bold text-foreground pl-4 leading-none">{item.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
