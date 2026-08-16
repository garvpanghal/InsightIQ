"use client";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";

/** Top navigation used across marketing + app shells. */
export function Nav({ variant = "marketing" }: { variant?: "marketing" | "app" }) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 backdrop-blur-xl bg-background/70">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <BarChart3 className="h-4 w-4" />
          </div>
          <span className="tracking-tight">
            Insight<span className="gradient-text">IQ</span>
          </span>
        </Link>

        <nav className="flex items-center gap-2">
          {variant === "marketing" ? (
            <>
              <Link href="#features" className="hidden sm:inline text-sm text-muted-foreground hover:text-foreground px-3 py-2">
                Features
              </Link>
              <Link href="/upload">
                <Button size="sm">Upload dataset</Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/upload">
                <Button variant="outline" size="sm">
                  New dataset
                </Button>
              </Link>
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
