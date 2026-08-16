"use client";

import * as React from "react";
import { motion } from "framer-motion";

interface TechItem {
  name: string;
}

interface TechCategory {
  title: string;
  items: TechItem[];
}

export function TechStack() {
  const categories: TechCategory[] = [
    {
      title: "Frontend",
      items: [
        { name: "Next.js 14" },
        { name: "React" },
        { name: "TypeScript" },
        { name: "Tailwind CSS" },
        { name: "shadcn/ui" },
      ],
    },
    {
      title: "Backend",
      items: [
        { name: "FastAPI" },
        { name: "Python" },
      ],
    },
    {
      title: "AI & Analytics",
      items: [
        { name: "Google Gemini" },
        { name: "Pandas" },
        { name: "Plotly" },
      ],
    },
    {
      title: "Data",
      items: [
        { name: "SQLite" },
        { name: "CSV" },
        { name: "Excel" },
      ],
    },
    {
      title: "Development",
      items: [
        { name: "Git" },
        { name: "GitHub" },
      ],
    },
  ];

  const headerVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
    },
  };

  const containerVariants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.08 },
    },
  };

  const categoryVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <section id="tech-stack" className="relative py-space-16 lg:py-space-24 border-t border-border/40 overflow-hidden bg-background">
      <div className="absolute left-1/2 bottom-0 -translate-x-1/2 h-[350px] w-[700px] rounded-full bg-primary/5 blur-[100px] opacity-10 pointer-events-none" />

      <div className="container relative px-space-4 sm:px-space-6 flex flex-col items-center">
        {/* Header */}
        <motion.div
          variants={headerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mx-auto max-w-3xl text-center flex flex-col items-center mb-space-12 lg:mb-space-16"
        >
          <h2 className="text-h2 font-semibold tracking-tight text-foreground">
            Built with Modern Technologies
          </h2>
          <p className="mt-space-4 text-base text-muted-foreground max-w-2xl leading-relaxed">
            InsightIQ combines modern frontend technologies, AI models, and data analytics libraries to deliver fast and intelligent business insights.
          </p>
        </motion.div>

        {/* Tech Stack Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-6 w-full"
        >
          {categories.map((category) => (
            <motion.div
              key={category.title}
              variants={categoryVariants}
              className="flex flex-col gap-space-3 rounded-xl border border-border/60 bg-card/60 p-space-5 text-left hover:border-primary/20 transition-all duration-normal"
            >
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-space-2 mb-0.5">
                {category.title}
              </h3>
              <div className="flex flex-col gap-space-2">
                {category.items.map((tech) => (
                  <div
                    key={tech.name}
                    className="inline-flex items-center rounded-lg border bg-background/50 px-space-3 py-space-1.5 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-default"
                  >
                    {tech.name}
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
export default TechStack;
