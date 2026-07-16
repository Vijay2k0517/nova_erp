"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, FolderGit, Users, Compass, Laptop, Sun, ShieldAlert, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface SearchPaletteProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export function SearchPalette({ open, setOpen }: SearchPaletteProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Navigation catalog index
  const navigationItems = [
    { title: "Dashboard Overview", type: "navigation", icon: Compass, href: "/" },
    { title: "Employees Directories", type: "navigation", icon: Users, href: "/employees" },
    { title: "Workspace projects boards", type: "navigation", icon: FolderGit, href: "/projects" },
    { title: "Finance overview", type: "navigation", icon: ShieldAlert, href: "/finance" },
  ];

  // Monitor shortcut Cmd+K or Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // Focus input automatically on open
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
    }
  }, [open]);

  if (!open) return null;

  const filteredItems = navigationItems.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (href: string) => {
    router.push(href);
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={() => setOpen(false)}
      />

      {/* Palette Card container */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl transition-all duration-200 transform scale-100 flex flex-col">
        {/* Search header bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-muted/30">
          <Search className="h-5 w-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-0 text-sm text-foreground placeholder:text-muted-foreground outline-hidden focus:ring-0 focus:outline-hidden"
            placeholder="Search NovaERP directory channels or commands..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
          />
          <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded border border-border bg-card px-1.5 font-mono text-[9px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        {/* Results Body */}
        <div className="max-h-80 overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No matching records found for "{query}"
            </div>
          ) : (
            <div className="space-y-1">
              <h5 className="text-[10px] font-bold text-muted-foreground pr-3 pl-3 uppercase tracking-wider text-left mb-2 mt-1 select-none">
                Navigation Indices
              </h5>
              {filteredItems.map((item) => (
                <button
                  key={item.title}
                  onClick={() => handleSelect(item.href)}
                  className="w-full text-left flex items-center justify-between p-3 rounded-md hover:bg-muted text-sm text-foreground transition-all cursor-pointer group border-0 bg-transparent"
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="h-4.5 w-4.5 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
                    <span>{item.title}</span>
                  </div>
                  <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 text-primary transition-all" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer shortcuts cheatsheet */}
        <div className="flex items-center justify-between border-t border-border bg-muted/20 px-4 py-2.5 text-[10px] text-muted-foreground select-none">
          <div className="flex gap-4">
            <span>
              <kbd className="bg-card border border-border px-1 rounded mr-1">↑↓</kbd> to navigate
            </span>
            <span>
              <kbd className="bg-card border border-border px-1 rounded mr-1">↵</kbd> to open
            </span>
          </div>
          <span>Phase 1 System Indexer</span>
        </div>
      </div>
    </div>
  );
}
