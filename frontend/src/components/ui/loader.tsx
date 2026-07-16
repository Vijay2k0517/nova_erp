import React from "react";
import { cn } from "@/lib/utils";

interface LoaderProps {
  fullscreen?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Loader({ fullscreen = false, className, size = "md" }: LoaderProps) {
  const sizeClasses = {
    sm: "h-6 w-6 border-2",
    md: "h-10 w-10 border-3",
    lg: "h-16 w-16 border-4",
  };

  const loaderElement = (
    <div
      className={cn(
        "animate-spin rounded-full border-t-primary border-r-transparent border-b-transparent border-l-transparent",
        sizeClasses[size],
        className
      )}
      style={{ borderColor: "rgba(37, 99, 235, 0.1)", borderTopColor: "#2563eb" }}
    />
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-xs">
        {loaderElement}
      </div>
    );
  }

  return <div className="flex items-center justify-center p-4">{loaderElement}</div>;
}
