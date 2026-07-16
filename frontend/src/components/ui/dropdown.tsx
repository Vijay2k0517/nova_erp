import React, { useState, useRef, useEffect, createContext, useContext } from "react";
import { cn } from "@/lib/utils";

interface DropdownContextType {
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const DropdownContext = createContext<DropdownContextType | undefined>(undefined);

export function Dropdown({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  // Press ESC to close
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <DropdownContext.Provider value={{ open, setOpen, triggerRef }}>
      <div className="relative inline-block text-left" ref={dropdownRef}>
        {children}
      </div>
    </DropdownContext.Provider>
  );
}

export function DropdownTrigger({
  children,
  asChild = false,
}: {
  children: React.ReactNode;
  asChild?: boolean;
}) {
  const context = useContext(DropdownContext);
  if (!context) throw new Error("DropdownTrigger must be wrapped in Dropdown");

  const handleClick = () => {
    context.setOpen(!context.open);
  };

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      ref: context.triggerRef,
      onClick: (e: any) => {
        handleClick();
        if (child.props.onClick) child.props.onClick(e);
      },
    });
  }

  return (
    <button
      ref={context.triggerRef}
      onClick={handleClick}
      type="button"
      className="inline-flex justify-center items-center cursor-pointer"
    >
      {children}
    </button>
  );
}

export function DropdownMenu({
  children,
  align = "right",
  className,
}: {
  children: React.ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  const context = useContext(DropdownContext);
  if (!context) throw new Error("DropdownMenu must be wrapped in Dropdown");

  if (!context.open) return null;

  return (
    <div
      className={cn(
        "absolute z-50 mt-2 w-56 rounded-md border border-border bg-card text-card-foreground shadow-lg focus:outline-hidden transform origin-top-right transition-all",
        {
          "right-0": align === "right",
          "left-0": align === "left",
        },
        className
      )}
      role="menu"
      aria-orientation="vertical"
    >
      <div className="py-1" role="none">
        {children}
      </div>
    </div>
  );
}

export function DropdownItem({
  children,
  onClick,
  className,
  danger = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  danger?: boolean;
}) {
  const context = useContext(DropdownContext);
  if (!context) throw new Error("DropdownItem must be wrapped in Dropdown");

  const handleItemClick = () => {
    if (onClick) onClick();
    context.setOpen(false);
  };

  return (
    <button
      onClick={handleItemClick}
      className={cn(
        "w-full text-left flex items-center px-4 py-2 text-sm text-foreground hover:bg-muted font-normal select-none transition-colors border-0 cursor-pointer",
        {
          "hover:bg-danger/10 hover:text-danger text-danger": danger,
        },
        className
      )}
      role="menuitem"
    >
      {children}
    </button>
  );
}
