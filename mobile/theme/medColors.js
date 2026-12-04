/**
 * Medication tag colors. Generated in OKLCH at one lightness and chroma
 * (light L≈0.66, dark L≈0.76) so the set reads as a family and sits well
 * next to the lavender accent. The light hex is what gets stored; the dark
 * variant is picked at render time.
 */
export const MED_COLORS = [
  { id: "red", light: "#D66F6E", dark: "#F6908D" },
  { id: "orange", light: "#D17746", dark: "#F19869" },
  { id: "yellow", light: "#B78A2C", dark: "#D5AA56" },
  { id: "green", light: "#5DA56E", dark: "#7FC48E" },
  { id: "mint", light: "#4CA492", dark: "#71C3B1" },
  { id: "teal", light: "#44A1B1", dark: "#6BC0CF" },
  { id: "blue", light: "#4B99D7", dark: "#6FB8F5" },
  { id: "indigo", light: "#798DDC", dark: "#98ACFA" },
  { id: "purple", light: "#9E80D1", dark: "#BCA0EF" },
  { id: "pink", light: "#C673A3", dark: "#E593C2" },
  { id: "brown", light: "#AC8B6B", dark: "#CBAA8B" },
  { id: "gray", light: "#8B92A2", dark: "#AAB1C1" },
]

export const DEFAULT_MED_COLOR = MED_COLORS[8].light // purple, matches the accent

// Colors stored by earlier versions, mapped to the closest palette entry.
// Stored values are left alone until the user edits that medication.
const LEGACY = {
  // v1.0 palette
  "#ff6b6b": "red",
  "#4ecdc4": "mint",
  "#45b7d1": "teal",
  "#96ceb4": "green",
  "#ffeead": "yellow",
  "#d4a5a5": "pink",
  "#9b59b6": "purple",
  "#3498db": "blue",
  "#1abc9c": "mint",
  "#f1c40f": "yellow",
  // Apple system colors (pre-release builds of this redesign)
  "#ff3b30": "red",
  "#ff9500": "orange",
  "#ffcc00": "yellow",
  "#34c759": "green",
  "#00c7be": "mint",
  "#30b0c7": "teal",
  "#007aff": "blue",
  "#5856d6": "indigo",
  "#af52de": "purple",
  "#ff2d55": "pink",
  "#a2845e": "brown",
  "#8e8e93": "gray",
}

const findEntry = (hex) => {
  if (!hex) return null
  const lower = String(hex).toLowerCase()
  const legacyId = LEGACY[lower]
  if (legacyId) return MED_COLORS.find((c) => c.id === legacyId)
  return MED_COLORS.find(
    (c) => c.light.toLowerCase() === lower || c.dark.toLowerCase() === lower,
  )
}

/** Normalise any stored color to a palette entry's light hex (for the form). */
export function normalizeMedColor(hex) {
  const entry = findEntry(hex)
  return entry ? entry.light : hex || DEFAULT_MED_COLOR
}

/** Color to draw for the current appearance. Unknown hexes pass through. */
export function resolveMedColor(hex, scheme = "light") {
  const entry = findEntry(hex)
  if (!entry) return hex || DEFAULT_MED_COLOR
  return scheme === "dark" ? entry.dark : entry.light
}

/** A palette color by id ("green", "blue"...), for the current appearance. */
export function paletteColor(id, scheme = "light") {
  const entry = MED_COLORS.find((c) => c.id === id) || MED_COLORS[0]
  return scheme === "dark" ? entry.dark : entry.light
}

/** Hex + alpha (0-1) → rgba string. */
export function withAlpha(hex, alpha) {
  const h = String(hex).replace("#", "")
  if (h.length !== 6) return hex
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}
