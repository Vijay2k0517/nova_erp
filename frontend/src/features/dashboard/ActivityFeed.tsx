"use client";

import React, { useState } from "react";
import { CheckSquare, Calendar, Activity, Square, CheckSquare as CheckIcon, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface ActivityFeedProps {
  activities: any[];
  meetings: any[];
  tasks: any[];
}

export function ActivityFeed({ activities, meetings, tasks }: ActivityFeedProps) {
  const [taskList, setTaskList] = useState(tasks);

  const toggleTask = (id: string) => {
    setTaskList((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const getRelativeTime = (dateInput: string | Date) => {
    const date = new Date(dateInput);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. Recent Activities Log Feed */}
      <Card className="flex flex-col">
        <CardHeader className="text-left pb-2 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Activities</CardTitle>
            <CardDescription>Live system audit event traces.</CardDescription>
          </div>
          <Activity className="h-4.5 w-4.5 text-primary" />
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto max-h-[360px] pt-4 pr-2">
          {activities.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground select-none">
              No recent activities logged
            </div>
          ) : (
            <div className="relative border-l border-border pl-4 ml-3 space-y-6 text-left">
              {activities.map((act) => (
                <div key={act.id} className="relative group select-none">
                  {/* Timeline bullet dot */}
                  <span className="absolute left-[-21px] top-1.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-border border-2 border-background group-hover:bg-primary group-hover:scale-110 transition-all" />
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                        {act.user_name}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{getRelativeTime(act.timestamp)}</span>
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider text-left bg-muted/40 px-1.5 py-0.5 rounded-md w-fit mt-0.5">
                      {act.action}
                    </span>
                    <p className="text-xs text-muted-foreground/80 leading-normal mt-1">{act.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Upcoming Meetings Calendar Widget */}
      <Card className="flex flex-col">
        <CardHeader className="text-left pb-2 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Upcoming Meetings</CardTitle>
            <CardDescription>Scheduled calendar operational events.</CardDescription>
          </div>
          <Calendar className="h-4.5 w-4.5 text-success" />
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto max-h-[360px] pt-4 space-y-4">
          {meetings.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground select-none">
              No upcoming sessions scheduled
            </div>
          ) : (
            meetings.map((meet) => (
              <div
                key={meet.id}
                className="flex items-center justify-between p-3 border border-border rounded-lg bg-inputPremium dark:bg-card/40 hover:bg-muted/30 transition-all select-none text-left"
              >
                <div className="flex flex-col gap-1 overflow-hidden">
                  <span className="text-sm font-semibold text-foreground truncate max-w-[170px]">
                    {meet.title}
                  </span>
                  <span className="text-xs text-muted-foreground">{meet.time}</span>
                </div>
                {/* Visual Avatar Participants count */}
                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground bg-muted px-2.5 py-1.5 rounded-md">
                  <span>{meet.participantsCount}</span>
                  <span className="text-[9px] uppercase tracking-wider">Pax</span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* 3. Mutable checkable Pending Tasks Checklist & AI Insights */}
      <Card className="flex flex-col">
        <CardHeader className="text-left pb-2 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Pending Tasks Checklist</CardTitle>
            <CardDescription>Daily actionable workflow items.</CardDescription>
          </div>
          <CheckSquare className="h-4.5 w-4.5 text-warning" />
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto max-h-[360px] pt-4 space-y-3">
          {taskList.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground select-none">
              No pending tasks listed
            </div>
          ) : (
            taskList.map((task) => (
              <button
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className="w-full text-left flex items-start gap-3 p-3 border border-border rounded-lg bg-card hover:bg-muted/20 transition-all cursor-pointer select-none group"
              >
                <div className="mt-0.5 shrink-0">
                  {task.completed ? (
                    <CheckIcon className="h-4.5 w-4.5 text-primary selection-none ml-[-1px]" />
                  ) : (
                    <Square className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                  )}
                </div>
                <div className="flex flex-col gap-1 overflow-hidden">
                  <span className={cn(
                    "text-sm font-semibold text-foreground leading-normal truncate max-w-[200px] transition-all",
                    task.completed ? "line-through text-muted-foreground/75" : ""
                  )}>
                    {task.title}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider text-left bg-muted/30 px-1.5 rounded-md w-fit">
                    Due: {task.dueDate}
                  </span>
                </div>
              </button>
            ))
          )}
          {/* Quick AI Insight banner box */}
          <div className="flex gap-2.5 p-3 rounded-lg border border-primary/20 bg-primary/5 text-left text-xs text-muted-foreground leading-relaxed select-none mt-4">
            <Sparkles className="h-4.5 w-4.5 text-primary shrink-0 mt-0.5" />
            <p>
              <strong className="text-primary font-semibold">Nova AI Agent:</strong> 3 pending project tasks are missing target milestone configurations. Assign roles to avoid delivery delays.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
