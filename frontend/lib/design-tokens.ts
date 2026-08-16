/**
 * InsightIQ Design Tokens (Legacy)
 * Centralized design system values for colors, spacing, typography, shadows, border radius, and motion.
 * Used by both CSS (via CSS custom properties) and TypeScript components.
 *
 * @deprecated This file is superseded by `lib/design-system/tokens.ts`.
 * Import from `@/lib/design-system/tokens` or `@/lib` instead.
 * This file will be removed once the full redesign is complete.
 */

export const designTokens = {
  // Color System (HSL values for CSS custom properties)
  colors: {
    // Brand - single distinctive accent
    brand: {
      DEFAULT: '262 83% 58%',
      hover: '262 83% 52%',
      muted: '262 50% 95%',
      mutedDark: '262 30% 12%',
    },

    // Semantic status colors
    success: '142 76% 36%',   // #10B981
    warning: '38 92% 50%',    // #F59E0B
    danger: '0 84% 60%',      // #EF4444
    info: '199 89% 48%',      // #0EA5E9

    // Neutral - minimal steps
    neutral: {
      50: '0 0% 98%',
      100: '0 0% 96%',
      200: '0 0% 90%',
      300: '0 0% 80%',
      400: '0 0% 65%',
      500: '0 0% 46%',
      600: '0 0% 35%',
      700: '0 0% 25%',
      800: '0 0% 15%',
      900: '0 0% 8%',
      950: '0 0% 4%',
    },
  },

  // Spacing Scale (4px base)
  spacing: {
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
    cardPadding: '1.5rem',      // 24px
    cardGap: '1rem',            // 16px
    sectionY: 'clamp(4rem, 8vh, 6rem)',  // Responsive section padding
    headerHeight: '3.5rem',     // 56px
    toolbarHeight: '3rem',      // 48px
  },

  // Typography Scale (fluid with clamp)
  typography: {
    fontSans: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontMono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',

    // Fluid type scale using clamp()
    display: 'clamp(2.5rem, 5vw, 4rem) / 1.05',
    h1: 'clamp(2rem, 4vw, 3rem) / 1.1',
    h2: 'clamp(1.5rem, 3vw, 2.25rem) / 1.2',
    h3: 'clamp(1.25rem, 2.5vw, 1.5rem) / 1.3',
    lg: 'clamp(1.125rem, 2vw, 1.25rem) / 1.6',
    base: '1rem / 1.6',
    sm: '0.875rem / 1.5',
    xs: '0.75rem / 1.4',
    mono: '0.875rem / 1.5',

    // Font weights
    fontNormal: '400',
    fontMedium: '500',
    fontSemibold: '600',
    fontBold: '700',
  },

  // Border Radius Scale
  borderRadius: {
    sm: '0.375rem',    // 6px - chips, badges
    md: '0.5rem',      // 8px - inputs, buttons
    lg: '0.75rem',     // 12px - cards
    xl: '1rem',        // 16px - modals, drawers
    '2xl': '1.5rem',   // 24px - hero elements
    full: '9999px',    // pills, avatars
  },

  // Shadows - Layered elevation
  shadows: {
    xs: '0 1px 2px rgb(0 0 0 / 0.03)',
    sm: '0 1px 3px rgb(0 0 0 / 0.05), 0 1px 2px rgb(0 0 0 / 0.04)',
    md: '0 4px 6px rgb(0 0 0 / 0.04), 0 2px 4px rgb(0 0 0 / 0.03)',
    lg: '0 10px 15px rgb(0 0 0 / 0.05), 0 4px 6px rgb(0 0 0 / 0.03)',
    xl: '0 20px 25px rgb(0 0 0 / 0.06), 0 8px 10px rgb(0 0 0 / 0.02)',

    // Colored shadow for primary actions
    brand: '0 8px 20px hsl(262 83% 58% / 0.25)',
  },

  // Motion - Respectful, fast
  motion: {
    duration: {
      instant: '50ms',
      fast: '150ms',
      normal: '250ms',
      slow: '350ms',
    },
    easing: {
      out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },

    // Semantic durations
    hover: '150ms',
    click: '50ms',
    transition: '250ms',
    modal: '350ms',
    toast: '500ms',
    skeleton: '1.5s',
  },

  // Breakpoints
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },

  // Z-Index Scale
  zIndex: {
    base: '0',
    dropdown: '100',
    sticky: '200',
    modal: '300',
    popover: '400',
    tooltip: '500',
    toast: '600',
  },

  // Component-specific defaults
  components: {
    button: {
      height: {
        sm: '2.25rem',   // 36px
        md: '2.5rem',    // 40px
        lg: '3rem',      // 48px
        icon: '2.5rem',  // 40px
        iconSm: '2rem',  // 32px
      },
      padding: {
        sm: '0.75rem',   // 12px
        md: '1rem',      // 16px
        lg: '1.5rem',    // 24px
      },
    },
    card: {
      padding: '1.5rem',
      gap: '1rem',
    },
    input: {
      height: '2.5rem',  // 40px
      padding: '0.75rem', // 12px
    },
  },
} as const;

// Type helpers for TypeScript usage
export type DesignTokens = typeof designTokens;
export type ColorScale = keyof typeof designTokens.colors.neutral;
export type SpacingScale = keyof typeof designTokens.spacing;
export type BorderRadiusScale = keyof typeof designTokens.borderRadius;
export type ShadowScale = keyof typeof designTokens.shadows;
export type DurationScale = keyof typeof designTokens.motion.duration;
export type EasingScale = keyof typeof designTokens.motion.easing;
export type BreakpointScale = keyof typeof designTokens.breakpoints;
export type ZIndexScale = keyof typeof designTokens.zIndex;

// Utility to get CSS custom property value
export function cssVar(path: string): string {
  return `var(--${path.replace(/\./g, '-')})`;
}

// Generate CSS custom properties string for :root
export function generateCSSVariables(prefix = ''): string {
  const lines: string[] = [];

  // Colors
  lines.push(`  --${prefix}brand: ${designTokens.colors.brand.DEFAULT};`);
  lines.push(`  --${prefix}brand-hover: ${designTokens.colors.brand.hover};`);
  lines.push(`  --${prefix}brand-muted: ${designTokens.colors.brand.muted};`);
  lines.push(`  --${prefix}brand-muted-dark: ${designTokens.colors.brand.mutedDark};`);
  lines.push(`  --${prefix}success: ${designTokens.colors.success};`);
  lines.push(`  --${prefix}warning: ${designTokens.colors.warning};`);
  lines.push(`  --${prefix}danger: ${designTokens.colors.danger};`);
  lines.push(`  --${prefix}info: ${designTokens.colors.info};`);

  // Neutral colors
  Object.entries(designTokens.colors.neutral).forEach(([key, value]) => {
    lines.push(`  --${prefix}neutral-${key}: ${value};`);
  });

  // Spacing
  Object.entries(designTokens.spacing).forEach(([key, value]) => {
    if (typeof value === 'string' && !value.includes('clamp')) {
      lines.push(`  --${prefix}space-${key}: ${value};`);
    }
  });

  // Border radius
  Object.entries(designTokens.borderRadius).forEach(([key, value]) => {
    lines.push(`  --${prefix}radius-${key}: ${value};`);
  });

  // Shadows
  Object.entries(designTokens.shadows).forEach(([key, value]) => {
    lines.push(`  --${prefix}shadow-${key}: ${value};`);
  });

  // Motion durations
  Object.entries(designTokens.motion.duration).forEach(([key, value]) => {
    lines.push(`  --${prefix}duration-${key}: ${value};`);
  });

  // Motion easings
  Object.entries(designTokens.motion.easing).forEach(([key, value]) => {
    lines.push(`  --${prefix}ease-${key}: ${value};`);
  });

  // Z-index
  Object.entries(designTokens.zIndex).forEach(([key, value]) => {
    lines.push(`  --${prefix}z-${key}: ${value};`);
  });

  return lines.join('\n');
}

export default designTokens;