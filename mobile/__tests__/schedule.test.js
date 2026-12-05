import {
  isScheduledOn,
  getDosesForDate,
  groupDosesBySlot,
  getDaySegments,
  doseState,
  SKIPPED,
  parseClockTime,
  formatClockTime,
  getCourseProgress,
  toDateKey,
  addDays,
} from "../lib/schedule"

const day = (y, m, d) => new Date(y, m - 1, d)

const med = (overrides = {}) => ({
  id: 1,
  name: "Test",
  type: "daily",
  times: ["Morning"],
  keys: ["k_0"],
  config: {},
  color: "#007AFF",
  ...overrides,
})

describe("isScheduledOn", () => {
  it("daily meds are always due", () => {
    expect(isScheduledOn(med(), day(2026, 1, 1))).toBe(true)
  })

  it("respects start date", () => {
    const m = med({ config: { startDate: "2026-03-10" } })
    expect(isScheduledOn(m, day(2026, 3, 9))).toBe(false)
    expect(isScheduledOn(m, day(2026, 3, 10))).toBe(true)
  })

  it("interval: every N days from start", () => {
    const m = med({
      type: "interval",
      config: { startDate: "2026-03-01", intervalDays: "3" },
    })
    expect(isScheduledOn(m, day(2026, 3, 1))).toBe(true)
    expect(isScheduledOn(m, day(2026, 3, 2))).toBe(false)
    expect(isScheduledOn(m, day(2026, 3, 4))).toBe(true)
  })

  it("cyclic: active days then break", () => {
    const m = med({
      type: "cyclic",
      config: { startDate: "2026-01-01", cycleDays: "28", activeDays: "21" },
    })
    expect(isScheduledOn(m, day(2026, 1, 21))).toBe(true) // day 20
    expect(isScheduledOn(m, day(2026, 1, 22))).toBe(false) // day 21
    expect(isScheduledOn(m, day(2026, 1, 29))).toBe(true) // next cycle
  })

  it("course (days): ends after duration", () => {
    const m = med({
      type: "course",
      config: { startDate: "2026-05-01", courseDuration: "7" },
    })
    expect(isScheduledOn(m, day(2026, 5, 7))).toBe(true)
    expect(isScheduledOn(m, day(2026, 5, 8))).toBe(false)
  })

  it("survives DST transitions", () => {
    const m = med({
      type: "interval",
      config: { startDate: "2026-03-01", intervalDays: "14" },
    })
    // US DST starts 2026-03-08
    expect(isScheduledOn(m, day(2026, 3, 15))).toBe(true)
  })
})

describe("doses", () => {
  const meds = [
    med({ id: 1, times: ["Night", "Morning"], keys: ["a_0", "a_1"] }),
    med({ id: 2, times: ["7:15 AM"], keys: ["b_0"] }),
    med({ id: 3, times: ["Morning"], keys: ["c_0"] }),
  ]

  it("sorts doses by time of day", () => {
    const doses = getDosesForDate(meds, day(2026, 1, 1))
    expect(doses.map((d) => d.key)).toEqual(["b_0", "a_1", "c_0", "a_0"])
  })

  it("groups doses by slot", () => {
    const groups = groupDosesBySlot(getDosesForDate(meds, day(2026, 1, 1)))
    expect(groups.map((g) => g.slot)).toEqual(["7:15 AM", "Morning", "Night"])
    expect(groups[1].doses).toHaveLength(2)
  })

  it("builds ring segments for a day", () => {
    const record = { data: { a_0: true, b_0: true, c_0: false } }
    const segs = getDaySegments(meds, record, day(2026, 1, 1))
    expect(segs).toHaveLength(4)
    expect(segs.filter((x) => x.completed)).toHaveLength(2)
  })
})

describe("dose state", () => {
  const morning = { key: "m_0", minutes: 8 * 60 }
  const evening = { key: "e_0", minutes: 18 * 60 }
  const today = day(2026, 3, 10)
  const at = (h, m = 0) => new Date(2026, 2, 10, h, m)

  it("reads taken and skipped from the record", () => {
    expect(doseState(morning, { m_0: true }, today, at(9))).toBe("taken")
    expect(doseState(morning, { m_0: SKIPPED }, today, at(9))).toBe("skipped")
    expect(doseState(morning, { m_0: false }, today, at(7))).toBe("pending")
  })

  it("turns missed two hours after the dose time, today only", () => {
    expect(doseState(morning, {}, today, at(10, 0))).toBe("pending")
    expect(doseState(morning, {}, today, at(10, 1))).toBe("missed")
    expect(doseState(evening, {}, today, at(18, 5))).toBe("pending")
  })

  it("treats past days as missed and future days as pending", () => {
    expect(doseState(evening, {}, day(2026, 3, 9), at(7))).toBe("missed")
    expect(doseState(morning, {}, day(2026, 3, 11), at(23))).toBe("pending")
  })

  it("at 6 PM, morning doses are missed and the evening ones are next", () => {
    const record = { data: { k_0: false } }
    const meds = [
      med({ id: 1, keys: ["k_0"], times: ["Morning"] }),
      med({ id: 2, keys: ["j_0"], times: ["Evening"] }),
    ]
    const segs = getDaySegments(meds, record, today, at(18))
    expect(segs.map((x) => x.state)).toEqual(["missed", "pending"])
  })
})

describe("clock times", () => {
  it("round-trips", () => {
    expect(parseClockTime("12:05 AM")).toBe(5)
    expect(parseClockTime("12:30 PM")).toBe(12 * 60 + 30)
    expect(parseClockTime("Morning")).toBeNull()
    const d = new Date(2026, 0, 1, 21, 7)
    expect(formatClockTime(d)).toBe("9:07 PM")
  })
})

describe("getCourseProgress", () => {
  it("reports current day of course", () => {
    const m = med({
      type: "course",
      config: { startDate: "2026-05-01", courseDuration: "10" },
    })
    expect(getCourseProgress(m, day(2026, 5, 3))).toMatchObject({
      mode: "days",
      day: 3,
      total: 10,
    })
  })

  it("ignores non-course meds", () => {
    expect(getCourseProgress(med(), day(2026, 5, 3))).toBeNull()
  })
})
