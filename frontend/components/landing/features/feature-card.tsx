"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { FeatureIllustration } from "./feature-illustration";

interface FeatureCardProps {
  type: "summary" | "health" | "explain" | "recommendations" | "quality" | "dashboard";
  title: string;
  description: string;
  icon: React.ReactNode;
}

export function FeatureCard({ type, title, description, icon }: FeatureCardProps) {
  const cardVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } 
    }
  };

  return (
    <motion.div
      variants={cardVariants}
      className="h-full flex"
    >
      <Card className="flex flex-col w-full transition-all duration-normal ease-out hover:shadow-md hover:-translate-y-0.5 border border-border/60 bg-card/60 group hover:border-primary/20">
        <CardContent className="pt-space-6 pb-space-3 px-space-4 flex flex-col justify-between flex-1 text-left">
          
          {/* Top Section: Icon & Header with optimized padding and gaps */}
          <div className="flex flex-col gap-space-4">
            <div className="flex items-center gap-space-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary group-hover:scale-105 transition-transform duration-normal flex-shrink-0">
                {icon}
              </div>
              <h3 className="text-sm font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">
                {title}
              </h3>
            </div>
            
            <p className="text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          {/* Bottom Section: Miniature Component Illustration — equal spacing above and below the divider */}
          <div className="mt-space-3 pt-space-3 border-t border-border/40 w-full flex items-end flex-1">
            <FeatureIllustration type={type} />
          </div>

        </CardContent>
      </Card>
    </motion.div>
  );
}
export default FeatureCard;
