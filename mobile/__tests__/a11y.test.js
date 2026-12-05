/**
 * What VoiceOver says for a day: the date, then how its doses went.
 */
import { dayAccessibilityLabel, longDate } from "../lib/format"
import { addDays, startOfDay } from "../lib/schedule"

// The real English strings, with i18n-js's "one"/"other" plurals.
jest.mock("../lib/i18n", () => {
  const en = jest.requireActual("../locales/en.json")
  const t = (key, opts = {}) => {
    let value = key.split(".").reduce((o, k) => o?.[k], en)
    if (value && typeof value === "object") value = opts.count === 1 ? value.one : value.other
    return String(value).replace(/%\{(\w+)\}/g, (_, k) => opts[k])
  }
  return { t, getCurrentLocale: () => "en" }
})

jest.mock("expo-localization", () => ({
  getCalendars: () => [{ uses24hourClock: false }],
}))

const seg = (...states) => states.map((state) => ({ state }))

describe("day labels for VoiceOver", () => {
  it("says today, the date and the progress, with skips", () => {
    const today = startOfDay(new Date())
    expect(
      dayAccessibilityLabel(today, seg("taken", "taken", "skipped", "pending")),
    ).toBe(`Today, ${longDate(today)}, 2 of 4 taken, 1 skipped`)
  })

  it("leaves out skips when there are none", () => {
    const day = addDays(startOfDay(new Date()), -3)
    expect(dayAccessibilityLabel(day, seg("taken", "missed"))).toBe(
      `${longDate(day)}, 1 of 2 taken`,
    )
  })

  it("says how many are scheduled on a future day", () => {
    const day = addDays(startOfDay(new Date()), 2)
    expect(dayAccessibilityLabel(day, seg("pending", "pending", "pending"))).toBe(
      `${longDate(day)}, 3 doses scheduled`,
    )
  })

  it("is just the date on a day with no doses", () => {
    const day = addDays(startOfDay(new Date()), -10)
    expect(dayAccessibilityLabel(day, [])).toBe(longDate(day))
  })
})
