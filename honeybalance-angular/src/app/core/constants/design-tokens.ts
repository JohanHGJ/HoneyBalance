// ============================================================================
// COLORES PRINCIPALES
// ============================================================================
export const COLORS = {
  // Dorado (color primario sutil)
  primary: '#FFD8A9',
  primaryHover: '#E8BD8B',
  secondary: '#D4A574',

  // Backgrounds
  bgPrimary: '#000000',
  bgSecondary: '#0E0E14',
  bgTertiary: '#0A0A0A',
  bgHover: '#121212',

  // Textos
  textPrimary: '#E7E7F0',
  textSecondary: '#A1A1B5',
  textTertiary: '#9CA3AF',
  textMuted: '#71717A',

  // Bordes
  borderPrimary: 'rgba(255, 216, 169, 0.3)',
  borderSecondary: 'rgba(255, 216, 169, 0.15)',
  borderHover: 'rgba(255, 216, 169, 0.5)',
  borderSubtle: 'rgba(63, 63, 70, 0.5)',

  // Estados
  success: '#22C55E',
  successLight: '#4ADE80',
  error: '#EF4444',
  errorLight: '#F87171',
  warning: '#F59E0B',
  info: '#3B82F6',
  infoLight: '#60A5FA',

  // Categorias
  blue: '#3B82F6',
  blueLight: '#60a5fa',
  blueLighter: '#93c5fd',
  purple: '#A855F7',
  purpleLight: '#c084fc',
  purpleIcon: 'rgba(147, 51, 234, 0.7)', // For KPI card icons
  green: '#22C55E',
  greenLight: '#4ADE80',
  greenLighter: '#86efac',
  red: '#EF4444',
  redLight: '#F87171',
  orange: '#F59E0B',
  yellow: '#fbbf24',
  gray: '#71717A',
  grayLight: '#94a3b8',

  // Indicadores de actividad
  activityHigh: '#86efac',
  activityMedium: '#fbbf24',
  activityLow: '#94a3b8',
} as const;

// ============================================================================
// SOMBRAS Y GLOWS
// ============================================================================
export const SHADOWS = {
  card: '1px 1px 1px 0px rgba(255, 216, 169, 0.25), 0 0 15px rgba(255, 216, 169, 0.10)',
  cardHover: '1px 1px 1px 0px rgba(255, 216, 169, 0.4), 0 0 25px rgba(255, 216, 169, 0.15), inset 0 0 0 1px rgba(255, 216, 169, 0.2)',
  cardKPI: '1px 1px 1px 0px rgba(255, 216, 169, 0.25), 0 0 15px rgba(255, 216, 169, 0.10)',
  cardKPIHover: '1px 1px 1px 0px rgba(255, 216, 169, 0.35), 0 0 20px rgba(255, 216, 169, 0.18)',
  dropdown: '0 0 30px rgba(255, 216, 169, 0.15)',
  datePickerHover: '0 0 20px rgba(255, 216, 169, 0.2)',
  fabGlow: '0 0 20px rgba(255, 216, 169, 0.6)',
} as const;

// ============================================================================
// BACKGROUNDS RGBA
// ============================================================================
export const BG_RGBA = {
  goldenSubtle: 'rgba(255, 216, 169, 0.05)',
  goldenLight: 'rgba(255, 216, 169, 0.1)',
  goldenMedium: 'rgba(255, 216, 169, 0.15)',
  goldenStrong: 'rgba(255, 216, 169, 0.2)',

  blueSubtle: 'rgba(59, 130, 246, 0.05)',
  blueLight: 'rgba(59, 130, 246, 0.1)',
  blueMedium: 'rgba(59, 130, 246, 0.15)',
  blueGoal: 'rgba(59, 130, 246, 0.08)', // For goal cards

  purpleSubtle: 'rgba(168, 85, 247, 0.05)',
  purpleLight: 'rgba(168, 85, 247, 0.1)',
  purpleMedium: 'rgba(168, 85, 247, 0.15)',
  purpleGoal: 'rgba(168, 85, 247, 0.08)', // For goal cards

  greenSubtle: 'rgba(34, 197, 94, 0.05)',
  greenLight: 'rgba(34, 197, 94, 0.08)',
  greenMedium: 'rgba(34, 197, 94, 0.15)',

  redSubtle: 'rgba(239, 68, 68, 0.05)',
  redLight: 'rgba(239, 68, 68, 0.08)',

  backdropBlur: 'rgba(0, 0, 0, 0.4)',
} as const;

// ============================================================================
// BORDES RGBA
// ============================================================================
export const BORDER_RGBA = {
  goldenSubtle: 'rgba(255, 216, 169, 0.1)',
  goldenLight: 'rgba(255, 216, 169, 0.15)',
  goldenMedium: 'rgba(255, 216, 169, 0.2)',
  goldenStrong: 'rgba(255, 216, 169, 0.3)',
  goldenStronger: 'rgba(255, 216, 169, 0.4)',

  blueLight: 'rgba(59, 130, 246, 0.2)',
  blueMedium: 'rgba(59, 130, 246, 0.3)',
  blueStrong: 'rgba(59, 130, 246, 0.4)',

  purpleLight: 'rgba(168, 85, 247, 0.2)',
  purpleMedium: 'rgba(168, 85, 247, 0.3)',
  purpleBorder: 'rgba(168, 85, 247, 0.15)', // For KPI cards

  greenLight: 'rgba(34, 197, 94, 0.2)',
  greenMedium: 'rgba(34, 197, 94, 0.3)',

  redLight: 'rgba(239, 68, 68, 0.2)',

  graySubtle: 'rgba(63, 63, 70, 0.5)',
  grayMedium: 'rgba(82, 82, 91, 0.7)',
} as const;

// ============================================================================
// ANIMACIONES
// ============================================================================
export const ANIMATIONS = {
  duration: {
    fast: '150ms',
    normal: '200ms',
    slow: '300ms',
    loading: '400ms',
    progress: '800ms',
  },
  scale: {
    hover: 1.02,
    hoverSmall: 1.05,
    tap: 0.95,
  },
} as const;
