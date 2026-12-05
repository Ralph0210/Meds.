/**
 * Medication icons. Keys are stored in the database, values are SF Symbols.
 * Never rename a key — add new ones instead. Every symbol must exist on
 * iOS 16.4 (SF Symbols 4), the app's minimum.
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
  // What it's for
  Heart: "heart.fill",
  Mind: "brain.head.profile",
  Sleep: "moon.zzz.fill",
  Lungs: "lungs.fill",
  Allergy: "allergens.fill",
  Fever: "thermometer.medium",
  Eye: "eye.fill",
  Ear: "ear.fill",
  Cold: "facemask.fill",
  Sun: "sun.max.fill",
  Herbal: "cup.and.saucer.fill",
  FirstAid: "cross.case.fill",
  Child: "figure.and.child.holdinghands",
  Pet: "pawprint.fill",
}

export const ICON_KEYS = Object.keys(ICONS)

export const symbolForIcon = (key) => ICONS[key] || ICONS.Pill
