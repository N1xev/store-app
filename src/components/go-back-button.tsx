"use client"

import { ArrowLeft } from "lucide-react";
import * as React from "react";

export default function GoBackButton() {
  const handleClick = React.useCallback(() => {
    // Use history.back to navigate to the previous page
    if (typeof window !== "undefined") {
      window.history.back();
    }
  }, []);

  return (
    <button
      onClick={handleClick}
      className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
    >
      <ArrowLeft className="h-4 w-4" />
      Go Back
    </button>
  );
}
