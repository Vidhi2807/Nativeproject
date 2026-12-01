// Central design system for ScamCheck (dark cybersecurity theme)

export const COLORS = {
  // Core backgrounds
  background: '#070D1F',
  surface: '#0F1A36',
  surfaceAlt: '#162447',
  border: '#223561',

  // Brand accents
  primary: '#38BDF8',
  primaryDark: '#0284C7',
  primarySoft: 'rgba(56, 189, 248, 0.14)',
  accent: '#6366F1',

  // Verdict / status colors
  safe: '#22C55E',
  safeBg: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.14)',

  // Text hierarchy
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
};

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  full: 999,
};

export const TYPOGRAPHY = {
  hero: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: COLORS.text,
  },
  title: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  caption: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
};
