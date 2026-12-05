import { getCalendars } from "expo-localization"
import { t, getCurrentLocale } from "./i18n"
import {
  isPresetSlot,
  parseClockTime,
  minutesToDate,
  daysBetween,
  getCourseProgress,
} from "./schedule"

export const dateLocale = () =>
  getCurrentLocale() === "zh-Hant" ? "zh-TW" : undefined

const PRESET_LABEL_KEYS = {
  Morning: "time.morning",
  Noon: "time.noon",
  Evening: "time.evening",
  Night: "time.night",
  "Before Meal": "time.beforeMeal",
  "After Meal": "time.afterMeal",
  Time: "time.time",
}

/** The phone's 12/24-hour setting; undefined lets the locale decide. */
function hour12() {
  const uses24 = getCalendars()[0]?.uses24hourClock
  return uses24 == null ? undefined : !uses24
}

/** Localised clock time that follows the phone's 12/24-hour setting,
 * e.g. "9:30 AM" / "上午9:30" / "21:30". */
export function formatMinutes(minutes) {
  return minutesToDate(minutes).toLocaleTimeString(dateLocale(), {
    hour: "numeric",
    minute: "2-digit",
    hour12: hour12(),
  })
}

/** "Morning" → localised preset name; "9:30 AM" → localised clock time. */
export function slotLabel(slot) {
  if (PRESET_LABEL_KEYS[slot]) return t(PRESET_LABEL_KEYS[slot])
  const minutes = parseClockTime(slot)
  return minutes == null ? slot : formatMinutes(minutes)
}

export const presetLabel = (slot) => t(PRESET_LABEL_KEYS[slot])

/** SF Symbol for a time-of-day section header. */
export function slotSymbol(slot, minutes) {
  if (slot === "Before Meal" || slot === "After Meal") return "fork.knife"
  if (minutes < 11 * 60) return "sunrise.fill"
  if (minutes < 17 * 60) return "sun.max.fill"
  if (minutes < 20 * 60) return "sunset.fill"
  return "moon.stars.fill"
}

/** Parse "2 pills" / "5mg" into { qty, unit }. */
export function parseDosage(med) {
  let qty = med.dosageQuantity
  let unit = med.dosageUnit
  if (!qty && med.dosage) {
    const match = String(med.dosage).match(/^([\d./]+)\s*(.*)$/)
    if (match) {
      qty = match[1]
      const raw = match[2].toLowerCase()
      if (raw.includes("pill")) unit = "pill"
      else if (raw === "mg") unit = "mg"
      else if (raw === "ml") unit = "ml"
      else unit = match[2] || "pill"
    }
  }
  return { qty, unit }
}

/** "1 pill", "500 mg" — localised. Falls back to the raw stored string. */
export function formatDosage(med) {
  const { qty, unit } = parseDosage(med)
  if (!qty) return med.dosage || ""
  const key = unit || "pill"
  const isKnown = ["pill", "mg", "ml"].includes(key)
  const label = isKnown
    ? t(`unit.${key}${key === "pill" && qty !== "1" && !qty.includes("/") ? "s" : ""}`)
    : key
  return `${qty} ${label}`.trim()
}

export function formatFrequency(med) {
  const map = {
    "1x Daily": t("form.onceDay"),
    "2x Daily": t("form.twiceDay"),
    "3x Daily": t("form.threeDay"),
  }
  if (map[med.frequency]) return map[med.frequency]
  const n = med.times?.length || 0
  return t("schedule.timesPerDay", { count: n })
}

/** Secondary line for a medication: "1 pill · Twice a day". */
export function medSummary(med) {
  return [formatDosage(med), formatFrequency(med)].filter(Boolean).join(" · ")
}

/** "Day 3 of 10" or "30-pill course". Null when not a course. */
export function courseLabel(med, date) {
  const progress = getCourseProgress(med, date)
  if (!progress) return null
  if (progress.mode === "quantity") {
    return t("course.quantity", {
      total: progress.total,
      unit: t(`unit.${parseDosage(med).unit || "pill"}s`, {
        defaultValue: parseDosage(med).unit,
      }),
    })
  }
  return t("course.day", { day: progress.day, total: progress.total })
}

/** "Today", "Yesterday", "Tomorrow" or weekday name. */
export function relativeDayTitle(date) {
  const diff = daysBetween(new Date(), date)
  if (diff === 0) return t("date.today")
  if (diff === -1) return t("date.yesterday")
  if (diff === 1) return t("date.tomorrow")
  return date.toLocaleDateString(dateLocale(), { weekday: "long" })
}

/** "Thursday, December 4" */
export function longDate(date) {
  return date.toLocaleDateString(dateLocale(), {
    weekday: "long",
    month: "long",
    day: "numeric",
  })
}

/**
 * What VoiceOver says for a day in the week strip or calendar: the date and
 * how its doses went, e.g. "Today, Friday, December 5, 2 of 6 taken, 1 skipped".
 * `segments` are getDaySegments' results.
 */
export function dayAccessibilityLabel(date, segments = []) {
  const diff = daysBetween(new Date(), date)
  const parts = [diff === 0 ? `${t("date.today")}, ${longDate(date)}` : longDate(date)]
  const total = segments.length
  if (total > 0) {
    if (diff > 0) {
      parts.push(t("summary.scheduled", { count: total }))
    } else {
      const count = (state) => segments.filter((s) => s.state === state).length
      parts.push(t("summary.progress", { taken: count("taken"), total }))
      const skipped = count("skipped")
      if (skipped) parts.push(t("dose.skippedCount", { count: skipped }))
    }
  }
  return parts.join(", ")
}

export function monthTitle(date) {
  return date.toLocaleDateString(dateLocale(), {
    month: "long",
    year: "numeric",
  })
}

/** Single-letter weekday headers starting Sunday, localised. */
export function weekdayInitials() {
  return Array.from({ length: 7 }, (_, i) => t(`date.weekday.${i}`))
}
