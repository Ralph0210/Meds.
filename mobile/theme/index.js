import { useColorScheme } from "react-native"

/**
 * One palette: neutral iOS grays + a single lavender accent taken from the
 * app icon. Medication colors (theme/medColors.js) share its lightness and
 * saturation so nothing clashes.
 *
 * iOS semantic colors (UIKit system colors) as hex/rgba so they work everywhere:
 * RN styles, react-native-svg, Reanimated color interpolation and SwiftUI.
 */
const light = {
  background: "#F2F2F7", // systemGroupedBackground
  surface: "#FFFFFF", // secondarySystemGroupedBackground
  surfaceRaised: "#F2F2F7", // tertiarySystemGroupedBackground
  fill: "rgba(120,120,128,0.12)", // tertiarySystemFill
  fillStrong: "rgba(120,120,128,0.2)", // secondarySystemFill
  label: "#000000",
  secondaryLabel: "rgba(60,60,67,0.6)",
  tertiaryLabel: "rgba(60,60,67,0.3)",
  separator: "rgba(60,60,67,0.18)",
  accent: "#7559C4", // lavender, from the app icon (5.2:1 on white)
  accentSoft: "rgba(117,89,196,0.12)",
  onAccent: "#FFFFFF",
  success: "#7559C4", // completion uses the accent: one color for "done"
  danger: "#DB4241",
  ringTrack: "rgba(120,120,128,0.16)",
}

const dark = {
  background: "#000000",
  surface: "#1C1C1E",
  surfaceRaised: "#2C2C2E",
  fill: "rgba(118,118,128,0.24)",
  fillStrong: "rgba(118,118,128,0.32)",
  label: "#FFFFFF",
  secondaryLabel: "rgba(235,235,245,0.6)",
  tertiaryLabel: "rgba(235,235,245,0.3)",
  separator: "rgba(84,84,88,0.6)",
  accent: "#9680DF",
  accentSoft: "rgba(150,128,223,0.2)",
  onAccent: "#FFFFFF",
  success: "#9680DF",
  danger: "#EF6661",
  ringTrack: "rgba(118,118,128,0.3)",
}

export const Palette = { light, dark }

/** Current colors + scheme. Re-renders when the system appearance changes. */
export function useTheme() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light"
  return { colors: Palette[scheme], scheme, isDark: scheme === "dark" }
}

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
}

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  card: 26, // iOS 26+ inset grouped corner radius
  full: 999,
}

/** iOS Dynamic Type sizes (default "Large" setting). */
export const Type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: "700" },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: "700" },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: "600" },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  body: { fontSize: 17, lineHeight: 22, fontWeight: "400" },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: "400" },
  subheadline: { fontSize: 15, lineHeight: 20, fontWeight: "400" },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  rounded: { fontFamily: "ui-rounded" },
}
