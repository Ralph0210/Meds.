/**
 * Medication colors: two-tone dusty pastels, softened to sit with the oat
 * cream and orchid accent. Each entry has a glyph color and a pale tile
 * behind it, for light and dark appearance. Generated
 * in OKLCH at matched lightness/chroma so no color looks heavier than the
 * others. `light` (the light-mode glyph) is the value stored in the database.
 */
export const MED_COLORS = [
  { id: "red", light: "#C06A64", dark: "#F4A69F", tileLight: "#FDE7E4", tileDark: "#402927" },
  { id: "orange", light: "#B47548", dark: "#E9B089", tileLight: "#FDE8DC", tileDark: "#3E2C1F" },
  { id: "yellow", light: "#AB8845", dark: "#D8B981", tileLight: "#F6EBD8", tileDark: "#392F1B" },
  { id: "green", light: "#659466", dark: "#A1CBA1", tileLight: "#E2F2E2", tileDark: "#253525" },
  { id: "mint", light: "#569484", dark: "#96CBBB", tileLight: "#DBF3EC", tileDark: "#1C362F" },
  { id: "teal", light: "#5191A1", dark: "#92C8D6", tileLight: "#D9F2F9", tileDark: "#1A353B" },
  { id: "blue", light: "#5E8AB8", dark: "#9BC2EB", tileLight: "#E1EFFD", tileDark: "#233242" },
  { id: "indigo", light: "#807EBA", dark: "#B8B7EE", tileLight: "#EBEBFE", tileDark: "#2E2E42" },
  { id: "purple", light: "#9D73B0", dark: "#D3AEE4", tileLight: "#F4E8FA", tileDark: "#372B3D" },
  { id: "pink", light: "#B36D89", dark: "#E8A8C0", tileLight: "#FDE6EE", tileDark: "#3F2931" },
  { id: "brown", light: "#9E7F6A", dark: "#D4B7A4", tileLight: "#F7EAE2", tileDark: "#392E26" },
  { id: "gray", light: "#8C828E", dark: "#C3BAC5", tileLight: "#F0EBF1", tileDark: "#332E34" },
]

export const DEFAULT_MED_COLOR = MED_COLORS[8].light // purple, kin to the orchid accent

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
  // Candy pastels from an earlier build of this redesign
  "#e05860": "red",
  "#d16d23": "orange",
  "#c08a12": "yellow",
  "#3da454": "green",
  "#23a28c": "mint",
  "#139cb6": "teal",
  "#2f91e2": "blue",
  "#7880e5": "indigo",
  "#a272d4": "purple",
  "#cd6199": "pink",
  "#b27f5c": "brown",
  "#868b9f": "gray",
  // Pre-release builds of this redesign
  "#d66f6e": "red",
  "#d17746": "orange",
  "#b78a2c": "yellow",
  "#5da56e": "green",
  "#4ca492": "mint",
  "#44a1b1": "teal",
  "#4b99d7": "blue",
  "#798ddc": "indigo",
  "#9e80d1": "purple",
  "#c673a3": "pink",
  "#ac8b6b": "brown",
  "#8b92a2": "gray",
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

/**
 * Glyph + tile colors for a stored color, for the current appearance.
 * Unknown custom hexes get a translucent tile of themselves.
 */
export function medTile(hex, scheme = "light") {
  const entry = findEntry(hex)
  if (!entry) {
    const fg = hex || DEFAULT_MED_COLOR
    return { fg, bg: withAlpha(fg, scheme === "dark" ? 0.22 : 0.14) }
  }
  return scheme === "dark"
    ? { fg: entry.dark, bg: entry.tileDark }
    : { fg: entry.light, bg: entry.tileLight }
}

/** Glyph + tile for a palette id ("green", "blue"...). */
export function paletteTile(id, scheme = "light") {
  const entry = MED_COLORS.find((c) => c.id === id) || MED_COLORS[0]
  return medTile(entry.light, scheme)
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
