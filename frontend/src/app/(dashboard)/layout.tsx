"use client";

import React, { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { Sidebar } from "@/components/layout/sidebar";
import { Navbar } from "@/components/layout/navbar";
import { SearchPalette } from "@/features/search/SearchPalette";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // If verifying token, display loader overlay
  if (loading) {
    return <Loader fullscreen size="lg" />;
  }

  // Guard routing fallback
  if (!user) {
    return null; 
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 1. Collapsible Sidebar */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* 2. Content view offsets */}
      <div className={cn(
        "flex flex-col min-h-screen transition-all duration-300",
        collapsed ? "md:pl-16" : "md:pl-64"
      )}>
        {/* Sticky Header Navbar */}
        <Navbar
          collapsed={collapsed}
          onMenuClick={() => setMobileOpen(!mobileOpen)}
          onSearchClick={() => setSearchOpen(true)}
        />

        {/* Dynamic Page content */}
        <main className="flex-1 p-6 md:p-8 max-w-(screen-2xl) mx-auto w-full space-y-6">
          {children}
        </main>
      </div>

      {/* Cmd+K Search Overlay */}
      <SearchPalette open={searchOpen} setOpen={setSearchOpen} />
    </div>
  );
}
