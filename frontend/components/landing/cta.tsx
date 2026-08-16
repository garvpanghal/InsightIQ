"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Cta() {
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <section id="cta" className="relative py-space-16 lg:py-space-24 border-t border-border/40 overflow-hidden bg-backgroundAlternate">
      <div className="container relative px-space-4 sm:px-space-6 flex flex-col items-center">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="w-full max-w-4xl rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 via-card/40 to-card/70 p-space-8 md:p-space-12 shadow-2xl relative overflow-hidden text-center flex flex-col items-center"
        >
          {/* Radial glow */}
          <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

          <h2 className="text-h2 font-semibold tracking-tight text-foreground max-w-xl">
            Ready to Analyze Your Data?
          </h2>
          <p className="mt-space-4 text-base text-muted-foreground max-w-xl leading-relaxed">
            Upload your first dataset and let InsightIQ generate interactive dashboards, executive summaries, and AI-powered business insights.
          </p>

          <div className="mt-space-8 flex flex-wrap justify-center gap-space-4">
            <Link href="/upload">
              <Button size="lg" className="group shadow-brand transition-all duration-normal">
                Upload Dataset
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="outline" className="transition-all duration-normal">
                Explore Dashboard
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
export default Cta;
