"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { 
  FileText, 
  Award, 
  Sparkles, 
  Lightbulb, 
  ShieldCheck, 
  LayoutGrid 
} from "lucide-react";
import { FeatureCard } from "./feature-card";

export function FeatureGrid() {
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.08,
      },
    },
  };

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

  const features = [
    {
      type: "summary" as const,
      title: "AI Executive Summary",
      description: "Automatically generates an executive-level overview of your dataset, highlighting trends, opportunities, and risks in seconds.",
      icon: <FileText className="h-5 w-5" />,
    },
    {
      type: "health" as const,
      title: "Business Health Score",
      description: "Calculates an overall health score using data quality, completeness, anomalies, and business metrics.",
      icon: <Award className="h-5 w-5" />,
    },
    {
      type: "explain" as const,
      title: "Explain Charts",
      description: "Click any visualization and receive AI-generated explanations describing trends, outliers, and patterns.",
      icon: <Sparkles className="h-5 w-5" />,
    },
    {
      type: "recommendations" as const,
      title: "AI Recommendations",
      description: "Receive practical recommendations based on detected patterns and business metrics to improve key figures.",
      icon: <Lightbulb className="h-5 w-5" />,
    },
    {
      type: "quality" as const,
      title: "Data Quality Analysis",
      description: "Automatically detect missing values, duplicates, incorrect data types, outliers, and inconsistent formatting.",
      icon: <ShieldCheck className="h-5 w-5" />,
    },
    {
      type: "dashboard" as const,
      title: "Interactive Dashboard",
      description: "Explore KPIs, charts, filters, and summaries through an intuitive, fully automated dashboard interface.",
      icon: <LayoutGrid className="h-5 w-5" />,
    },
  ];

  return (
    <section id="features" className="relative py-space-12 lg:py-space-16 border-t border-border/40 overflow-hidden bg-backgroundAlternate">
      {/* Background radial glow */}
      <div className="absolute left-1/2 bottom-0 -translate-x-1/2 h-[350px] w-[700px] rounded-full bg-primary/5 blur-[100px] opacity-15 pointer-events-none" />

      <div className="container relative px-space-4 sm:px-space-6 flex flex-col items-center">
        
        {/* Header Section - reduced size by 15% (text-h3) and tightened spacing */}
        <motion.div
          variants={headerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mx-auto max-w-3xl text-center flex flex-col items-center mb-space-8 lg:mb-space-10"
        >
          <h2 className="text-h3 font-semibold tracking-tight text-foreground">
            Powerful AI Analytics, Built Into Every Dataset
          </h2>
          <p className="mt-space-3 text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Upload a CSV or Excel file and InsightIQ automatically profiles your data, uncovers trends, detects issues, and generates interactive AI-powered business insights.
          </p>
        </motion.div>

        {/* Feature Cards Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-6 lg:gap-space-8 w-full"
        >
          {features.map((feat) => (
            <FeatureCard
              key={feat.title}
              type={feat.type}
              title={feat.title}
              description={feat.description}
              icon={feat.icon}
            />
          ))}
        </motion.div>

      </div>
    </section>
  );
}
export default FeatureGrid;
