"use client";

import * as React from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { cn } from "@/lib/utils";

interface AvatarProps extends React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  AvatarProps
>(({ className, size = "md", ...props }, ref) => {
  const sizeClasses = {
    xs: "h-6 w-6 text-xs",
    sm: "h-8 w-8 text-sm",
    md: "h-10 w-10 text-base",
    lg: "h-12 w-12 text-lg",
    xl: "h-16 w-16 text-xl",
  };

  return (
    <AvatarPrimitive.Root
      ref={ref}
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full bg-muted",
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
});
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn("aspect-square h-full w-full", className)}
    {...props}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      "flex h-full w-full items-center justify-center rounded-full bg-muted text-muted-foreground",
      className
    )}
    {...props}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

export { Avatar, AvatarImage, AvatarFallback };

// Avatar Group component
interface AvatarGroupProps {
  children: React.ReactNode;
  max?: number;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  overlap?: "none" | "sm" | "md" | "lg";
}

const sizeClasses = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
};

const overlapValues = {
  none: 0,
  sm: -8,
  md: -12,
  lg: -16,
};

export function AvatarGroup({
  children,
  max = 5,
  className,
  size = "md",
  overlap = "md",
}: AvatarGroupProps) {
  const sizeClass = sizeClasses[size];
  const overlapValue = overlapValues[overlap];
  const kids = React.Children.toArray(children).slice(0, max);
  const remaining = React.Children.count(children) - max;

  return (
    <div
      className={cn("flex items-center", className)}
      style={{ marginLeft: overlapValue }}
      aria-label="User avatars"
    >
      {kids.map((child, index) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<any>, {
              className: cn(
                sizeClass,
                "ring-2 ring-background",
                child.props.className
              ),
              style: { zIndex: kids.length - index, marginLeft: index > 0 ? overlapValue : 0 },
            })
          : child
      )}
      {remaining > 0 && (
        <div
          className={cn(
            sizeClass,
            "flex items-center justify-center rounded-full bg-muted ring-2 ring-background font-medium text-xs text-muted-foreground"
          )}
          style={{ marginLeft: overlapValue }}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
}