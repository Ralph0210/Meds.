import { useColorScheme, useWindowDimensions } from "react-native"

/**
 * Meds. identity: lavender pill on oat paper. A warm cream ground, plum ink
 * and one purple accent taken from the app icon. Neutrals carry a trace of
 * the plum (mauve grays, plum-black) so the warm paper and the cool purple
 * meet halfway instead of clashing. Cards are flat white, no shadows.
 *
 * Hex/rgba only, so values work in RN styles, SVG, Reanimated and SwiftUI.
 */
const ACCENTS = {
  violet: { light: "#7B50B9", soft: "#EDE5FE", dark: "#B699EB", softDark: "#332647" },
  orchid: { light: "#944AAA", soft: "#F5E2FB", dark: "#CA92DC", softDark: "#3A2341" },
  plum: { light: "#723776", soft: "#F8E1F9", dark: "#CF9ED1", softDark: "#3D233E" },
}
const ACCENT = ACCENTS.orchid

const light = {
  background: "#F8F1EA", // oat cream
  surface: "#FFFFFF",
  surfaceRaised: "#F2E7DF",
  fill: "rgba(70,35,70,0.06)",
  fillStrong: "rgba(70,35,70,0.11)",
  label: "#291C2C", // plum ink
  secondaryLabel: "#7A6D79", // mauve gray
  tertiaryLabel: "#BFB3BC",
  separator: "rgba(70,35,70,0.10)",
  accent: ACCENT.light,
  accentSoft: ACCENT.soft,
  onAccent: "#FFFFFF",
  success: ACCENT.light, // "done" uses the accent: one color for completion
  danger: "#D24F39",
  ringTrack: "rgba(70,35,70,0.08)",
  muted: "#9E919C", // skipped and missed doses: ring segments, the skipped check
}

const dark = {
  background: "#120E13", // plum night
  surface: "#1D171E",
  surfaceRaised: "#2A222B",
  fill: "rgba(240,225,245,0.07)",
  fillStrong: "rgba(240,225,245,0.13)",
  label: "#F5F0F6",
  secondaryLabel: "#AAA1AD",
  tertiaryLabel: "#635A65",
  separator: "rgba(240,225,245,0.10)",
  accent: ACCENT.dark,
  accentSoft: ACCENT.softDark,
  onAccent: "#1D171E", // plum ink on the light dark-mode accent
  success: ACCENT.dark,
  danger: "#ED7761",
  ringTrack: "rgba(240,225,245,0.11)",
  muted: "#827785",
}

export const Palette = { light, dark }

/** Current colors + scheme. Re-renders when the system appearance changes. */
export function useTheme() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light"
  const colors = Palette[scheme]
  const isDark = scheme === "dark"
  return { colors, scheme, isDark }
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

/**
 * iOS Dynamic Type sizes (default "Large" setting). Titles use SF Pro
 * Rounded for a friendlier voice; reading text stays SF Pro.
 */
const ROUNDED = "ui-rounded"
export const Type = {
  largeTitle: { fontFamily: ROUNDED, fontSize: 34, lineHeight: 41, fontWeight: "800" },
  title1: { fontFamily: ROUNDED, fontSize: 28, lineHeight: 34, fontWeight: "700" },
  title2: { fontFamily: ROUNDED, fontSize: 22, lineHeight: 28, fontWeight: "700" },
  title3: { fontFamily: ROUNDED, fontSize: 20, lineHeight: 25, fontWeight: "700" },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  body: { fontSize: 17, lineHeight: 22, fontWeight: "400" },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: "400" },
  subheadline: { fontSize: 15, lineHeight: 20, fontWeight: "400" },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  rounded: { fontFamily: ROUNDED },
}

/**
 * How far text may grow with the phone's text size (maxFontSizeMultiplier).
 * Text inside a fixed shape, like a day's ring or the title row the toolbar
 * buttons share, stops early so it never spills out. Everything else grows
 * all the way.
 */
export const MaxScale = {
  title: 1.5,
  inShape: 1.2,
}

/** Text size setting as a multiple of the default (1 at "Large"). */
export const useFontScale = () => useWindowDimensions().fontScale

/** A symbol size that grows with the text beside it, up to twice as big. */
export function useSymbolSize(size) {
  return Math.round(size * Math.min(useFontScale(), 2))
}

/** A control's size, grown with the text size up to 1.5 times. */
export function useControlSize(size) {
  return Math.round(size * Math.min(useFontScale(), 1.5))
}

/** At the accessibility text sizes, side-by-side layouts stack instead. */
export const useStacked = () => useFontScale() >= 1.6

/** Widest a page's content gets: on iPad and Mac it sits in a readable column. */
export const MAX_CONTENT_WIDTH = 720
export function useContentWidth() {
  return Math.min(useWindowDimensions().width, MAX_CONTENT_WIDTH)
}
