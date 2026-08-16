"use client";

import Link from "next/link";
import { BarChart3 } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/40 py-space-10 bg-background select-none">
      <div className="container px-space-4 sm:px-space-6 flex flex-col md:flex-row items-center justify-between gap-space-6">
        
        {/* Logo and Description */}
        <div className="flex flex-col items-center md:items-start gap-space-2 text-center md:text-left">
          <div className="flex items-center gap-space-2 text-sm font-semibold">
            <div className="grid h-6 w-6 place-items-center rounded-md bg-primary/10 text-primary">
              <BarChart3 className="h-3.5 w-3.5" />
            </div>
            <span>InsightIQ</span>
          </div>
          <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
            Local AI data profiling and interactive intelligence sandbox.
          </p>
          <p className="text-[10px] text-muted-foreground/60 font-medium">
            Built by Garv Panghal.
          </p>
        </div>

        {/* Navigation links */}
        <nav className="flex flex-wrap items-center justify-center gap-space-6 text-xs font-semibold text-muted-foreground">
          <Link href="#features" className="hover:text-foreground transition-colors">
            Features
          </Link>
          <Link href="#demo" className="hover:text-foreground transition-colors">
            Demo
          </Link>
          <Link href="/upload" className="hover:text-foreground transition-colors">
            Upload Dataset
          </Link>
        </nav>

        {/* Copyright info */}
        <div className="text-[10px] text-muted-foreground/60 font-medium">
          &copy; {new Date().getFullYear()} InsightIQ. All rights reserved.
        </div>

      </div>
    </footer>
  );
}
export default Footer;
