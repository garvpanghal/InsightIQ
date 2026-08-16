"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ReplayButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

export function ReplayButton({ onClick, disabled }: ReplayButtonProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-space-2 text-xs font-semibold select-none transition-all duration-normal ease-out shadow-xs border border-border/60 hover:bg-accent/40"
    >
      <RotateCcw className="h-3.5 w-3.5" />
      <span>Replay Demo</span>
    </Button>
  );
}
export default ReplayButton;
