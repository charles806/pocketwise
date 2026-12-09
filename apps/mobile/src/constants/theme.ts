export const colors = {
  primary: "#4f46e5",
  primaryDark: "#4338ca",
  primaryLight: "#eef2ff",
  primarySoft: "#f5f3ff",

  background: "#f8fafc",
  surface: "#ffffff",

  text: "#0f172a",
  textSecondary: "#475569",
  muted: "#64748b",
  muted2: "#94a3b8",

  border: "#e2e8f0",
  borderLight: "#f1f5f9",

  spend: "#4f46e5",
  savings: "#10b981",
  emergency: "#f43f5e",
  flex: "#f59e0b",

  success: "#059669",
  successLight: "#ecfdf5",
  successBorder: "#d1fae5",

  danger: "#e11d48",
  dangerText: "#b91c1c",
  dangerLight: "#fef2f2",
  dangerBorder: "#fecaca",

  warning: "#d97706",
  warningLight: "#fffbeb",
  warningBorder: "#fde68a",

  infoLight: "#e0e7ff",
  infoBorder: "#c7d2fe",

  overlay: "rgba(0,0,0,0.4)",
  inputBg: "#f8f7fb",
  inputBorderFocus: "#4f65dc",
} as const;

export const walletMeta: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  spend: { label: "Spend", color: colors.spend, bg: "#eef2ff" },
  savings: { label: "Savings", color: colors.savings, bg: "#ecfdf5" },
  emergency: { label: "Emergency", color: colors.emergency, bg: "#ffe4e6" },
  flex: { label: "Flex", color: colors.flex, bg: "#fffbeb" },
};

export const radius = {
  sm: 10,
  md: 12,
  lg: 14,
  xl: 16,
  card: 18,
  panel: 24,
  sheet: 28,
  full: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const breakpoints = { sm: 640, md: 768, lg: 1024 } as const;

export const shadow = {
  card: {
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 3,
  },
  primary: {
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  none: {
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
} as const;

export const typography = {
  fontFamily: "DMSans_400Regular",
  fontFamilyMedium: "DMSans_500Medium",
  fontFamilySemibold: "DMSans_600SemiBold",
  fontFamilyBold: "DMSans_700Bold",
  headingFont: "PlusJakartaSans_800ExtraBold",
  headingFontBold: "PlusJakartaSans_700Bold",

  sizes: {
    caption: 11,
    small: 12,
    body: 13,
    base: 14,
    medium: 15,
    large: 17,
    xl: 20,
    heading: 24,
    headingLg: 26,
  },
} as const;
