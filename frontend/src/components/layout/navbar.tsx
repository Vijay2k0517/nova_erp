"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
} from "@/components/ui/dropdown";
import { Menu, Bell, Search, LogOut, Settings, User as UserIcon, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavbarProps {
  onMenuClick: () => void;
  onSearchClick: () => void;
  collapsed: boolean;
}

export function Navbar({ onMenuClick, onSearchClick, collapsed }: NavbarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [unreadNotifications, setUnreadNotifications] = useState([
    { id: 1, title: "Database Seeding Succeeded", desc: "150 employees directories successfully configured.", time: "5 mins ago", read: false },
    { id: 2, title: "Low Reserves Alert", desc: "Item fitting SKU-1045 has dropped below safety margin.", time: "15 mins ago", read: false },
    { id: 3, title: "HR Compliance Check", desc: "QA Department has reported 100% daily clock-in completions.", time: "2 hours ago", read: true },
  ]);

  const handleMarkAllRead = () => {
    setUnreadNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const getBreadcrumbName = (path: string) => {
    if (path === "/") return "Dashboard";
    const segments = path.split("/").filter(Boolean);
    return segments.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(" > ");
  };

  const totalUnread = unreadNotifications.filter((n) => !n.read).length;

  return (
    <header className={cn(
      "h-16 sticky top-0 z-20 flex items-center justify-between px-6 bg-card/85 backdrop-blur-md border-b border-border transition-all duration-300",
      collapsed ? "md:left-16" : "md:left-64"
    )}>
      {/* Left controls: responsive trigger & breadcrumbs */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-md hover:bg-muted text-foreground cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Breadcrumb Indicator */}
        <nav aria-label="Breadcrumb" className="hidden sm:block">
          <ol className="flex items-center space-x-1.5 text-sm font-medium">
            <li className="text-muted-foreground select-none">NovaERP</li>
            <li className="text-muted-foreground/60 select-none">/</li>
            <li className="text-foreground tracking-wide font-semibold">
              {getBreadcrumbName(pathname)}
            </li>
          </ol>
        </nav>
      </div>

      {/* Right controls: search, notifications, profile, dark toggle */}
      <div className="flex items-center gap-4">
        {/* Search trigger */}
        <button
          onClick={onSearchClick}
          className="flex h-9 w-40 lg:w-60 items-center justify-between rounded-md border border-border bg-input px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted/80 transition-colors select-none text-left cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Launch Search...
          </span>
          <kbd className="hidden lg:inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-card px-1.5 font-mono text-[10px] font-medium opacity-100">
            <span className="text-[8px]">⌘</span>K
          </kbd>
        </button>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notifications Icon Dropdown */}
        <Dropdown>
          <DropdownTrigger>
            <div className="relative p-2 rounded-md hover:bg-muted cursor-pointer transition-colors text-foreground">
              <Bell className="h-5 w-5" />
              {totalUnread > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[9px] font-bold text-white ring-2 ring-card animate-pulse">
                  {totalUnread}
                </span>
              )}
            </div>
          </DropdownTrigger>
          <DropdownMenu className="w-80">
            <div className="p-3 border-b border-border flex items-center justify-between">
              <span className="font-semibold text-sm">Notifications Overview</span>
              {totalUnread > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs text-primary hover:underline hover:border-0 border-0 bg-transparent cursor-pointer font-medium"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-64 overflow-y-auto">
              {unreadNotifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground select-none">
                  No alerts listed
                </div>
              ) : (
                unreadNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "p-3 border-b border-border/50 text-left hover:bg-muted/50 transition-colors flex flex-col gap-1",
                      !n.read ? "bg-primary/5" : ""
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cn("text-xs font-semibold", !n.read ? "text-primary" : "text-foreground")}>
                        {n.title}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{n.time}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-normal">{n.desc}</p>
                  </div>
                ))
              )}
            </div>
            <div className="p-2 border-t border-border text-center">
              <button className="text-xs text-muted-foreground hover:text-foreground font-semibold hover:border-0 border-0 bg-transparent w-full py-1 cursor-pointer">
                View all notifications board
              </button>
            </div>
          </DropdownMenu>
        </Dropdown>

        {/* Profile Dropdown */}
        {user && (
          <Dropdown>
            <DropdownTrigger>
              <button className="flex items-center gap-2 p-1.5 rounded-md hover:bg-muted transition-colors cursor-pointer border-0 bg-transparent">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white font-bold text-xs select-none">
                  {user.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <span className="hidden md:block text-sm font-semibold text-foreground truncate max-w-[100px] text-left">
                  {user.name.split(" ")[0]}
                </span>
              </button>
            </DropdownTrigger>
            <DropdownMenu className="w-56">
              <div className="px-4 py-3 border-b border-border text-left">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Logged in as</span>
                <span className="text-sm font-semibold text-foreground block truncate mt-1 leading-none">{user.name}</span>
                <span className="text-xs text-muted-foreground truncate block mt-1">{user.email}</span>
              </div>
              <DropdownItem onClick={() => window.location.href = "/profile"}>
                <UserIcon className="h-4 w-4 mr-2" />
                Profile Settings
              </DropdownItem>
              <DropdownItem onClick={() => window.location.href = "/help"}>
                <HelpCircle className="h-4 w-4 mr-2" />
                Help Desk Center
              </DropdownItem>
              <DropdownItem onClick={logout} danger>
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        )}
      </div>
    </header>
  );
}
