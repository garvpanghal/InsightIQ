"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { DemoPlayer } from "./demo-player";

export function DemoSection() {
  const headerVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  return (
    <section id="demo" className="relative py-space-16 lg:py-space-24 border-t border-border/40 overflow-hidden bg-background">
      {/* Background radial glow */}
      <div className="absolute left-1/2 top-0 -translate-x-1/2 h-[350px] w-[700px] rounded-full bg-primary/5 blur-[100px] opacity-15 pointer-events-none" />

      <div className="container relative px-space-4 sm:px-space-6 flex flex-col items-center">
        
        {/* Header Title */}
        <motion.div
          variants={headerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mx-auto max-w-3xl text-center flex flex-col items-center mb-space-10 lg:mb-space-14"
        >
          <h2 className="text-h2 font-semibold tracking-tight text-foreground">
            See InsightIQ in Action
          </h2>
          <p className="mt-space-4 text-base text-muted-foreground max-w-2xl leading-relaxed">
            Watch how InsightIQ transforms a raw spreadsheet into AI-powered business insights in just a few seconds.
          </p>
        </motion.div>

        {/* Interactive Demo Player */}
        <div className="w-full max-w-5xl mx-auto">
          <DemoPlayer />
        </div>

      </div>
    </section>
  );
}
export default DemoSection;
