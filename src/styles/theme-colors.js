// Theme-aware color utility
// This file provides inline style objects that respect the CSS variable theme

export const themeColors = {
  // Backgrounds
  bgPrimary: 'var(--bg-primary)',
  bgSecondary: 'var(--bg-secondary)',
  bgTertiary: 'var(--bg-tertiary)',
  bgGradient: 'var(--bg-gradient)',
  cardBg: 'var(--card-bg)',
  glassBg: 'var(--glass-bg)',

  // Text
  textPrimary: 'var(--text-primary)',
  textSecondary: 'var(--text-secondary)',
  textTertiary: 'var(--text-tertiary)',

  // Borders
  borderPrimary: 'var(--border-primary)',
  borderSecondary: 'var(--border-secondary)',
  glassBorder: 'var(--glass-border)',

  // Accents
  accentPrimary: 'var(--accent-primary)',
  accentSecondary: 'var(--accent-secondary)',
  accentTertiary: 'var(--accent-tertiary)',
  accentGradient: 'var(--accent-gradient)',

  // Shadows
  shadowSm: 'var(--shadow-sm)',
  shadowMd: 'var(--shadow-md)',
  shadowLg: 'var(--shadow-lg)',

  // Input
  inputBg: 'var(--input-bg)',
  inputBorder: 'var(--input-border)',
  inputFocusBorder: 'var(--input-focus-border)',
  inputFocusShadow: 'var(--input-focus-shadow)',
};

// Common gradient backgrounds (legacy purple gradient replaced with accent gradient)
export const gradients = {
  primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  primaryLight: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
  primaryCard: 'linear-gradient(135deg, #ffffff 0%, #f8f9ff 100%)',
};
