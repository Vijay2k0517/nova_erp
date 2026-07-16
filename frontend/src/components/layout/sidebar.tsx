"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  FolderGit,
  Package,
  CircleDollarSign,
  FileCheck,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  HelpCircle,
  ShieldAlert,
  Compass,
  Award,
  Clock,
  Calendar,
  BarChart3,
  Target,
  FileText,
  PhoneCall
} from "lucide-react";

interface MenuItem {
  title: string;
  href: string;
  icon: React.ComponentType<any>;
  roles?: string[]; // Allowed roles (RBAC)
}

const MENU_GROUPS = [
  {
    heading: "Core",
    items: [
      { title: "Dashboard", href: "/", icon: LayoutDashboard },
      { title: "Projects", href: "/projects", icon: FolderGit },
    ] as MenuItem[],
  },
  {
    heading: "Human Resources",
    items: [
      { title: "Staff Directory", href: "/employees", icon: Users },
      { title: "Org Structure", href: "/org-chart", icon: Compass },
      { title: "Departments", href: "/departments", icon: Award },
      { title: "Attendance", href: "/attendance", icon: Clock },
      { title: "Leaves & Vacation", href: "/leaves", icon: Calendar },
      { title: "HR Analytics", href: "/analytics", icon: BarChart3, roles: ["Admin", "HR", "Manager"] },
    ] as MenuItem[],
  },
  {
    heading: "Sales & CRM",
    items: [
      { title: "Sales Dashboard", href: "/crm", icon: BarChart3 },
      { title: "Customer Book", href: "/crm/customers", icon: Users },
      { title: "Leads Log", href: "/crm/leads", icon: PhoneCall },
      { title: "Sales Pipeline", href: "/crm/pipeline", icon: Target },
      { title: "Quotes & Contracts", href: "/crm/contracts", icon: FileText },
    ] as MenuItem[],
  },
  {
    heading: "Operations",
    items: [
      { title: "Inventory", href: "/inventory", icon: Package, roles: ["Admin", "Manager"] },
      { title: "Finance", href: "/finance", icon: CircleDollarSign, roles: ["Admin"] },
      { title: "Reports", href: "/reports", icon: FileCheck, roles: ["Admin", "HR", "Manager"] },
    ] as MenuItem[],
  },
];

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  
  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const hasRoleAccess = (item: MenuItem) => {
    if (!item.roles) return true;
    if (!user) return false;
    return item.roles.includes(user.role);
  };

  const navContent = (
    <div className="flex flex-col h-full bg-sidebar-bg text-sidebar-foreground border-r border-sidebar-border">
      {/* Brand Logo header */}
      <div className={cn(
        "flex items-center p-6 border-b border-sidebar-border/50",
        collapsed ? "justify-center" : "justify-between"
      )}>
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white font-bold text-lg select-none">
            N
          </div>
          {!collapsed && (
            <div className="flex flex-col text-left">
              <span className="font-bold text-sm tracking-wide text-white leading-none">NovaERP</span>
              <span className="text-[10px] text-muted-foreground mt-0.5">Enterprise Suite</span>
            </div>
          )}
        </Link>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="hidden md:flex h-6 w-6 items-center justify-center rounded-md border border-sidebar-border hover:bg-sidebar-active text-muted-foreground hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Group Items */}
      <div className="flex-1 px-4 py-6 overflow-y-auto space-y-6">
        {MENU_GROUPS.map((group) => {
          // Filter out items that the user doesn't have access to
          const visibleItems = group.items.filter(hasRoleAccess);
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.heading} className="space-y-2">
              {!collapsed && (
                <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-left pl-2 select-none">
                  {group.heading}
                </h4>
              )}
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.title}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all group relative cursor-pointer",
                        isActive
                          ? "bg-primary text-white"
                          : "hover:bg-sidebar-active text-sidebar-foreground/80 hover:text-white"
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0 transition-transform group-hover:scale-105" />
                      {!collapsed && <span className="truncate">{item.title}</span>}
                      {collapsed && (
                        <div className="absolute left-[70px] bg-sidebar-bg border border-sidebar-border rounded-md px-2.5 py-1 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50 premium-shadow">
                          {item.title}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* User profile details and settings footer */}
      <div className="p-4 border-t border-sidebar-border/50 bg-sidebar-bg/60">
        <div className="flex flex-col gap-2">
          <Link
            href="/profile"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium hover:bg-sidebar-active text-sidebar-foreground/80 hover:text-white transition-colors group cursor-pointer",
              pathname === "/profile" ? "bg-sidebar-active text-white" : ""
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Settings</span>}
          </Link>
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium hover:bg-danger/10 text-danger/80 hover:text-danger hover:border-0 border-0 bg-transparent transition-colors group cursor-pointer text-left"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>

        {/* User Card */}
        {!collapsed && user && (
          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-sidebar-border/30 pl-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary font-bold text-xs select-none">
              {user.name.split(" ").map((n) => n[0]).join("")}
            </div>
            <div className="flex flex-col text-left overflow-hidden">
              <span className="text-sm font-semibold truncate text-white leading-none">{user.name}</span>
              <span className="text-[10px] text-muted-foreground truncate uppercase font-bold tracking-wider mt-1.5 flex items-center gap-1">
                {user.role === "Admin" && <ShieldAlert className="h-2.5 w-2.5 text-amber-500" />}
                {user.role}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar panel */}
      <aside className={cn(
        "hidden md:block h-screen fixed top-0 left-0 z-30 transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}>
        {navContent}
      </aside>

      {/* Mobile Drawer panel */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Overlay backdrop */}
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          {/* Drawer container */}
          <aside className="relative flex flex-col w-64 h-full z-10 transition-transform transform duration-300">
            {navContent}
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-[-44px] h-8 w-8 rounded-full bg-sidebar-bg border border-sidebar-border text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </aside>
        </div>
      )}
    </>
  );
}
