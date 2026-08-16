/**
 * InsightIQ Design System Tokens
 * Centralized design tokens for colors, spacing, typography, shadows, radius, and motion.
 * All components should import from this file instead of hardcoding values.
 */

import type React from "react";

// ============================================================================
// COLOR TOKENS
// ============================================================================

export const colors = {
  // Brand - Single accent color
  brand: {
    DEFAULT: 'hsl(var(--brand))',
    hover: 'hsl(var(--brand-hover))',
    muted: 'hsl(var(--brand-muted))',
    mutedDark: 'hsl(var(--brand-muted-dark))',
  },

  // Semantic Status Colors
  success: 'hsl(var(--success))',
  warning: 'hsl(var(--warning))',
  danger: 'hsl(var(--danger))',
  info: 'hsl(var(--info))',

  // Neutral Backgrounds
  bg: {
    DEFAULT: 'hsl(var(--background))',
    alternate: 'hsl(var(--background-alternate))',
    elevated: 'hsl(var(--bg-elevated))',
    overlay: 'rgba(0, 0, 0, 0.5)',
    glass: 'hsl(var(--bg-glass))',
  },

  // Neutral Foregrounds
  fg: {
    DEFAULT: 'hsl(var(--foreground))',
    muted: 'hsl(var(--fg-muted))',
    subtle: 'hsl(var(--fg-subtle))',
    inverse: 'hsl(var(--fg-inverse))',
  },

  // Borders
  border: {
    DEFAULT: 'hsl(var(--border))',
    strong: 'hsl(var(--border-strong))',
    focus: 'hsl(var(--brand))',
  },

  // Component-specific backgrounds
  card: {
    DEFAULT: 'hsl(var(--card))',
    foreground: 'hsl(var(--card-foreground))',
    hover: 'hsl(var(--card-hover))',
  },

  // Input states
  input: {
    DEFAULT: 'hsl(var(--input))',
    focus: 'hsl(var(--brand))',
    error: 'hsl(var(--danger))',
  },

  // Ring/focus
  ring: {
    DEFAULT: 'hsl(var(--ring))',
    offset: 'hsl(var(--ring-offset))',
  },
} as const;

// ============================================================================
// SPACING TOKENS
// ============================================================================

export const spacing = {
  // Base scale (4px base)
  0: '0',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem',     // 96px

  // Semantic spacing
  cardPadding: 'var(--card-padding)',
  cardGap: 'var(--card-gap)',
  sectionY: 'var(--section-y)',
  headerH: 'var(--header-h)',
  toolbarH: 'var(--toolbar-h)',
} as const;

// ============================================================================
// TYPOGRAPHY TOKENS
// ============================================================================

export const typography = {
  // Font families
  fontFamily: {
    sans: 'var(--font-sans)',
    mono: 'var(--font-mono)',
  },

  // Fluid font sizes using clamp()
  fontSize: {
    display: 'var(--text-display)',
    h1: 'var(--text-h1)',
    h2: 'var(--text-h2)',
    h3: 'var(--text-h3)',
    lg: 'var(--text-lg)',
    base: 'var(--text-base)',
    sm: 'var(--text-sm)',
    xs: 'var(--text-xs)',
    mono: 'var(--text-mono)',
  },

  // Font weights
  fontWeight: {
    normal: 'var(--font-normal)',
    medium: 'var(--font-medium)',
    semibold: 'var(--font-semibold)',
    bold: 'var(--font-bold)',
  },

  // Line heights
  lineHeight: {
    tight: '1.1',
    snug: '1.375',
    normal: '1.6',
    relaxed: '1.75',
  },

  // Letter spacing
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.02em',
  },
} as const;

// ============================================================================
// BORDER RADIUS TOKENS
// ============================================================================

export const borderRadius = {
  sm: 'var(--radius-sm)',     // 6px - chips, badges
  md: 'var(--radius-md)',     // 8px - inputs, buttons
  lg: 'var(--radius-lg)',     // 12px - cards
  xl: 'var(--radius-xl)',     // 16px - modals, drawers
  '2xl': 'var(--radius-2xl)', // 24px - hero elements
  full: 'var(--radius-full)', // 9999px - pills, avatars
} as const;

// ============================================================================
// SHADOW TOKENS
// ============================================================================

export const shadows = {
  xs: 'var(--shadow-xs)',
  sm: 'var(--shadow-sm)',
  md: 'var(--shadow-md)',
  lg: 'var(--shadow-lg)',
  xl: 'var(--shadow-xl)',
  '2xl': 'var(--shadow-2xl)',
  brand: 'var(--shadow-brand)',
  brandLg: 'var(--shadow-brand-lg)',
} as const;

// ============================================================================
// MOTION TOKENS
// ============================================================================

export const motion = {
  // Durations
  duration: {
    instant: 'var(--duration-instant)',   // 50ms
    fast: 'var(--duration-fast)',         // 150ms
    normal: 'var(--duration-normal)',     // 250ms
    slow: 'var(--duration-slow)',         // 350ms
    slower: 'var(--duration-slower)',     // 500ms
  },

  // Easings
  easing: {
    out: 'var(--ease-out)',
    spring: 'var(--ease-spring)',
    inOut: 'var(--ease-in-out)',
  },

  // Semantic durations
  hover: 'var(--duration-hover)',
  click: 'var(--duration-click)',
  transition: 'var(--duration-transition)',
  modal: 'var(--duration-modal)',
  toast: 'var(--duration-toast)',
  skeleton: 'var(--duration-skeleton)',

  // Reduced motion media query
  prefersReducedMotion: '@media (prefers-reduced-motion: reduce)',
} as const;

// ============================================================================
// BREAKPOINT TOKENS
// ============================================================================

export const breakpoints = {
  sm: '640px',    // Mobile landscape / small tablet
  md: '768px',    // Tablet
  lg: '1024px',   // Small desktop
  xl: '1280px',   // Desktop
  '2xl': '1536px', // Large desktop

  // Sidebar breakpoint
  sidebar: '1024px',
} as const;

// ============================================================================
// Z-INDEX TOKENS
// ============================================================================

export const zIndex = {
  base: 0,
  dropdown: 100,
  sticky: 200,
  fixed: 250,
  modalBackdrop: 280,
  modal: 300,
  popover: 400,
  tooltip: 500,
  toast: 600,
} as const;

// ============================================================================
// COMPONENT-SPECIFIC TOKENS
// ============================================================================

export const componentTokens = {
  // Button
  button: {
    height: {
      sm: '2.25rem',    // 36px
      md: '2.5rem',     // 40px
      lg: '3rem',       // 48px
      icon: '2.5rem',   // 40px
      iconSm: '2rem',   // 32px
    },
    padding: {
      sm: '0 0.75rem',
      md: '0 1rem',
      lg: '0 1.5rem',
    },
    fontSize: {
      sm: 'var(--text-sm)',
      md: 'var(--text-base)',
      lg: 'var(--text-lg)',
    },
    borderRadius: 'var(--radius-md)',
  },

  // Input
  input: {
    height: '2.5rem',           // 40px
    padding: '0 0.75rem',       // 12px horizontal
    fontSize: 'var(--text-sm)',
    borderRadius: 'var(--radius-md)',
  },

  // Card
  card: {
    padding: 'var(--card-padding)',
    gap: 'var(--card-gap)',
    borderRadius: 'var(--radius-lg)',
  },

  // Badge
  badge: {
    height: '1.5rem',           // 24px
    padding: '0 0.5rem',        // 8px horizontal
    fontSize: 'var(--text-xs)',
    borderRadius: 'var(--radius-sm)',
  },

  // Modal/Drawer
  modal: {
    borderRadius: 'var(--radius-xl)',
    maxWidth: '32rem',          // 512px
    maxHeight: '90vh',
  },

  // Drawer
  drawer: {
    width: '28rem',             // 448px
    mobileWidth: '100%',
  },

  // Tooltip
  tooltip: {
    padding: '0.375rem 0.75rem', // 6px 12px
    fontSize: 'var(--text-xs)',
    borderRadius: 'var(--radius-sm)',
    maxWidth: '16rem',          // 256px
  },

  // Toast
  toast: {
    padding: '1rem 1.25rem',     // 16px 20px
    fontSize: 'var(--text-sm)',
    borderRadius: 'var(--radius-lg)',
    minWidth: '20rem',          // 320px
    maxWidth: '28rem',          // 448px
  },

  // Avatar
  avatar: {
    size: {
      xs: '1.5rem',   // 24px
      sm: '2rem',     // 32px
      md: '2.5rem',   // 40px
      lg: '3rem',     // 48px
      xl: '4rem',     // 64px
    },
    borderRadius: 'var(--radius-full)',
  },
} as const;

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type ColorToken = keyof typeof colors;
export type SpacingToken = keyof typeof spacing;
export type TypographyToken = keyof typeof typography.fontSize;
export type BorderRadiusToken = keyof typeof borderRadius;
export type ShadowToken = keyof typeof shadows;
export type MotionDurationToken = keyof typeof motion.duration;
export type BreakpointToken = keyof typeof breakpoints;
export type ZIndexToken = keyof typeof zIndex;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get a CSS custom property value for a token
 * Useful for inline styles or when CSS variables aren't available
 */
export function getTokenValue(category: string, token: string): string {
  return `var(--${category}-${token})`;
}

/**
 * Create a style object with design tokens
 * Useful for React inline styles
 */
export function createTokenStyles(tokens: Record<string, string>): React.CSSProperties {
  return tokens as React.CSSProperties;
}

/**
 * Generate a complete component token set
 */
export function generateComponentTokens(
  base: Record<string, string>,
  overrides: Record<string, string> = {}
): Record<string, string> {
  return { ...base, ...overrides };
}