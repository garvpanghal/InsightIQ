"use client";

import * as React from "react";
import Link from "next/link";
import { BarChart3, Github, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/theme-toggle";

const NAV_LINKS = [
  { label: "Home", href: "#hero" },
  { label: "Features", href: "#features" },
  { label: "Workflow", href: "#demo" },
  { label: "About", href: "#tech-stack" },
] as const;

const NAVBAR_HEIGHT = 64; // h-16 = 4rem = 64px

export function LandingNavbar() {
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState<string>("#hero");

  // Track scroll position for glassmorphism styling
  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Intersection Observer based scroll-spy for active section tracking
  React.useEffect(() => {
    const sectionIds = ["hero", "features", "demo", "how-it-works", "tech-stack", "cta"];
    const observers: IntersectionObserver[] = [];

    // Map observed sections to nav items
    const sectionToNav: Record<string, string> = {
      hero: "#hero",
      features: "#features",
      demo: "#demo",
      "how-it-works": "#demo",
      "tech-stack": "#tech-stack",
      cta: "#tech-stack",       // CTA is part of the "About" area
    };

    const visibleSections = new Set<string>();

    const updateActive = () => {
      // Priority: whichever nav-mapped section appears first in document order
      for (const id of sectionIds) {
        if (visibleSections.has(id)) {
          setActiveSection(sectionToNav[id] || "#hero");
          return;
        }
      }
    };

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              visibleSections.add(id);
            } else {
              visibleSections.delete(id);
            }
          });
          updateActive();
        },
        {
          rootMargin: `-${NAVBAR_HEIGHT + 16}px 0px -40% 0px`,
          threshold: 0,
        }
      );

      observer.observe(el);
      observers.push(observer);
    });

    return () => {
      observers.forEach((o) => o.disconnect());
    };
  }, []);

  // Smooth scroll handler that accounts for fixed navbar height
  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();

    if (href === "#hero") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const targetId = href.replace("#", "");
      const el = document.getElementById(targetId);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - NAVBAR_HEIGHT - 8;
        window.scrollTo({ top, behavior: "smooth" });
      }
    }

    setIsMobileMenuOpen(false);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-normal ease-out",
        isScrolled
          ? "backdrop-blur-2xl bg-background/75 border-b border-border/50 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          : "bg-transparent border-b border-transparent"
      )}
    >
      <div className="container flex h-16 items-center justify-between px-space-4 sm:px-space-6">
        {/* Logo */}
        <a
          href="#hero"
          onClick={(e) => scrollToSection(e, "#hero")}
          className="flex items-center gap-space-3 font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md"
        >
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <BarChart3 className="h-4 w-4" />
          </div>
          <span className="tracking-tight text-base font-semibold">
            Insight<span className="gradient-text font-bold">IQ</span>
          </span>
        </a>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-space-6">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => scrollToSection(e, link.href)}
              className={cn(
                "text-sm font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm px-space-2 py-space-1 relative",
                activeSection === link.href
                  ? "text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {link.label}
              {/* Active indicator underline */}
              {activeSection === link.href && (
                <motion.span
                  layoutId="nav-active-underline"
                  className="absolute -bottom-0.5 left-space-2 right-space-2 h-[2px] rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
            </a>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-space-3">
          <Link
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md p-space-2"
            aria-label="GitHub Repository"
          >
            <Github className="h-5 w-5" />
          </Link>
          <ThemeToggle />
          <Link href="/upload">
            <Button size="sm" className="font-medium">
              Upload Dataset
            </Button>
          </Link>
        </div>

        {/* Mobile Actions and Hamburger */}
        <div className="flex md:hidden items-center gap-space-2">
          <ThemeToggle />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-expanded={isMobileMenuOpen}
            aria-label="Toggle navigation menu"
            aria-controls="mobile-menu"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="md:hidden border-b border-border/60 bg-background/95 backdrop-blur-xl overflow-hidden"
          >
            <div className="container flex flex-col gap-space-4 px-space-4 py-space-6">
              <nav className="flex flex-col gap-space-2">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => scrollToSection(e, link.href)}
                    className={cn(
                      "text-sm font-medium py-space-2 px-space-3 rounded-md hover:bg-accent transition-colors",
                      activeSection === link.href ? "text-foreground bg-accent/50" : "text-muted-foreground"
                    )}
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <div className="h-px bg-border/60" />
              <div className="flex flex-col gap-space-3">
                <Link
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-space-2 text-sm font-medium text-muted-foreground hover:text-foreground py-space-2 px-space-3 rounded-md hover:bg-accent transition-colors"
                >
                  <Github className="h-5 w-5" />
                  <span>GitHub Repository</span>
                </Link>
                <Link href="/upload" onClick={() => setIsMobileMenuOpen(false)}>
                  <Button className="w-full justify-center font-medium">
                    Upload Dataset
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
