/**
 * Medication icons. Keys are stored in the database, values are SF Symbols.
 * Never rename a key — add new ones instead.
 */
export const ICONS = {
  Pill: "pill.fill",
  Capsule: "pills.fill",
  Tablet: "oval.fill",
  Liquid: "waterbottle.fill",
  Drops: "eyedropper.halffull",
  Injection: "syringe.fill",
  Inhaler: "inhaler.fill",
  Spray: "nose.fill",
  Powder: "aqi.medium",
  Cream: "drop.halffull",
  Gel: "drop.fill",
  Foam: "bubbles.and.sparkles.fill",
  Lotion: "hands.and.sparkles.fill",
  Topical: "bandage.fill",
  Vial: "cross.vial.fill",
  Vitamin: "leaf.fill",
}

// Keys that may exist in older databases but aren't offered in the picker.
const ALIASES = {
  Sun: "sun.max.fill",
}

export const ICON_KEYS = Object.keys(ICONS)

export const symbolForIcon = (key) => ICONS[key] || ALIASES[key] || ICONS.Pill
