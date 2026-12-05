/**
 * Scheduling logic shared by Today, History and the week strip.
 *
 * Pure functions only (no React, no DB) so they can be unit tested.
 */

const DAY_MS = 24 * 60 * 60 * 1000

/** Local midnight for a date. */
export const startOfDay = (date) => {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

/** "YYYY-MM-DD" in local time (the format records are stored with). */
export const toDateKey = (date) => {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

/** Parse "YYYY-MM-DD" as a local date (not UTC). */
export const parseDateKey = (key) => {
  if (!key) return null
  const [y, m, d] = key.split("-").map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

/** Whole calendar days from a to b. Rounds to survive DST shifts. */
export const daysBetween = (a, b) =>
  Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS)

export const isSameDay = (a, b) => daysBetween(a, b) === 0

export const addDays = (date, n) => {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

/**
 * Whether a medication is due on a given day, based on its start date and
 * schedule type (daily, interval, cyclic, course).
 */
export function isScheduledOn(med, date) {
  const config = med?.config || {}
  const start = parseDateKey(config.startDate)
  const diff = start ? daysBetween(start, date) : null

  if (start && diff < 0) return false

  if (med.type === "interval") {
    const interval = parseInt(config.intervalDays, 10) || 1
    if (interval > 1 && start) return diff % interval === 0
  }

  if (med.type === "cyclic" && start) {
    const cycle = parseInt(config.cycleDays, 10) || 28
    const active = parseInt(config.activeDays, 10) || 21
    return diff % cycle < active
  }

  if (med.type === "course" && config.durationMode !== "quantity" && start) {
    const duration = parseInt(config.courseDuration, 10) || 1
    return diff < duration
  }

  return true
}

// Default clock times for the named time-of-day presets, in minutes.
export const PRESET_MINUTES = {
  "Before Meal": 7 * 60 + 30,
  Morning: 8 * 60,
  "After Meal": 8 * 60 + 30,
  Noon: 12 * 60,
  Evening: 18 * 60,
  Night: 21 * 60,
}

export const PRESET_SLOTS = Object.keys(PRESET_MINUTES)

export const isPresetSlot = (slot) => slot in PRESET_MINUTES

/** Parse "9:30 AM" into minutes since midnight. Returns null if unparseable. */
export function parseClockTime(str) {
  const match = String(str || "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!match) return null
  let h = parseInt(match[1], 10)
  const m = parseInt(match[2], 10)
  const period = match[3].toUpperCase()
  if (period === "PM" && h !== 12) h += 12
  if (period === "AM" && h === 12) h = 0
  return h * 60 + m
}

/** Format a Date as the "9:30 AM" string the database stores. */
export function formatClockTime(date) {
  let h = date.getHours()
  const m = String(date.getMinutes()).padStart(2, "0")
  const period = h >= 12 ? "PM" : "AM"
  if (h > 12) h -= 12
  if (h === 0) h = 12
  return `${h}:${m} ${period}`
}

/** Minutes since midnight for a slot ("Morning" or "9:30 AM"). */
export function slotMinutes(slot) {
  if (isPresetSlot(slot)) return PRESET_MINUTES[slot]
  const parsed = parseClockTime(slot)
  return parsed ?? PRESET_MINUTES.Morning
}

/** Date (today) at the given minutes since midnight. */
export function minutesToDate(minutes, base = new Date()) {
  const d = new Date(base)
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
  return d
}

/**
 * All doses due on a date, one per (medication, time slot), sorted by time.
 * Each dose: { key, med, slot, index, minutes }
 */
export function getDosesForDate(meds = [], date) {
  const doses = []
  for (const med of meds) {
    if (!isScheduledOn(med, date)) continue
    const keys = med.keys || []
    keys.forEach((key, index) => {
      const slot = med.times?.[index] ?? med.schedule?.[index] ?? "Morning"
      doses.push({ key, med, slot, index, minutes: slotMinutes(slot) })
    })
  }
  return doses.sort((a, b) => a.minutes - b.minutes || a.med.id - b.med.id)
}

/**
 * Group doses into time-of-day sections, in time order.
 * Returns [{ slot, minutes, doses }]
 */
export function groupDosesBySlot(doses) {
  const groups = new Map()
  for (const dose of doses) {
    if (!groups.has(dose.slot)) {
      groups.set(dose.slot, { slot: dose.slot, minutes: dose.minutes, doses: [] })
    }
    groups.get(dose.slot).doses.push(dose)
  }
  return [...groups.values()].sort((a, b) => a.minutes - b.minutes)
}

/**
 * Stored value for a dose the user chose to skip. Records hold `true` for
 * taken; every version reads only `=== true` as taken, so older builds and
 * backups see a skip as "not taken" and nothing breaks.
 */
export const SKIPPED = "skipped"

// How long after its time a dose still counts as "up next" rather than missed.
export const DOSE_GRACE_MINUTES = 120

/**
 * Where a dose stands: "taken", "skipped" (by the user), "missed" (its time,
 * plus grace, has passed) or "pending" (still ahead). Missed is shown, never
 * stored, so a dose can still be checked off late.
 */
export function doseState(dose, data, date, now = new Date()) {
  const value = data?.[dose.key]
  if (value === true) return "taken"
  if (value === SKIPPED) return "skipped"
  const day = startOfDay(date).getTime()
  const today = startOfDay(now).getTime()
  if (day > today) return "pending"
  if (day < today) return "missed"
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  return nowMinutes > dose.minutes + DOSE_GRACE_MINUTES ? "missed" : "pending"
}

/** Ring segments for a day: one per dose, in time order. */
export function getDaySegments(meds, record, date, now = new Date()) {
  const data = record?.data || {}
  return getDosesForDate(meds, date).map((dose) => {
    const state = doseState(dose, data, date, now)
    return { state, completed: state === "taken" }
  })
}

/**
 * Course progress label data. Returns null for non-course medications.
 * { mode: "days", day, total, progress } or { mode: "quantity", total }
 */
export function getCourseProgress(med, date) {
  if (med.type !== "course") return null
  const config = med.config || {}
  const total = parseInt(config.courseDuration, 10) || 0
  if (!total) return null
  if (config.durationMode === "quantity") return { mode: "quantity", total }
  const start = parseDateKey(config.startDate) || startOfDay(new Date())
  const day = daysBetween(start, date) + 1
  return {
    mode: "days",
    day: Math.max(1, Math.min(day, total)),
    total,
    progress: Math.max(0, Math.min(day / total, 1)),
  }
}
