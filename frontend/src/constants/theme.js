// Central design system for ScamCheck (Dark Cybersecurity & Clean Light themes)

export const DARK_COLORS = {
  background: '#070D1F',
  surface: '#0F1A36',
  surfaceAlt: '#162447',
  border: '#223561',

  primary: '#38BDF8',
  primaryDark: '#0284C7',
  primarySoft: 'rgba(56, 189, 248, 0.14)',
  accent: '#6366F1',

  safe: '#22C55E',
  safeBg: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.14)',

  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  isDark: true,
};

export const LIGHT_COLORS = {
  background: '#F1F5F9',
  surface: '#FFFFFF',
  surfaceAlt: '#E2E8F0',
  border: '#CBD5E1',

  primary: '#0284C7',
  primaryDark: '#0369A1',
  primarySoft: 'rgba(2, 132, 199, 0.12)',
  accent: '#4F46E5',

  safe: '#16A34A',
  safeBg: 'rgba(22, 163, 74, 0.12)',
  warning: '#D97706',
  warningBg: 'rgba(217, 119, 6, 0.12)',
  danger: '#DC2626',
  dangerBg: 'rgba(220, 38, 38, 0.12)',

  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  isDark: false,
};

export function getThemeColors(mode) {
  return mode === 'light' ? LIGHT_COLORS : DARK_COLORS;
}

// Keep COLORS exported for backward compatibility with existing components
export const COLORS = DARK_COLORS;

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
