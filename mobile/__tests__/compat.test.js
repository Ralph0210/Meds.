/**
 * Upgrade safety: data written by v1.0.x must load, display and re-save
 * unchanged in this version. Runs against a real SQLite database
 * (Node's built-in driver) through the app's own db-core.
 */
import { DatabaseSync } from "node:sqlite"
import {
  initDatabaseCore,
  getMedicationsCore,
  updateMedicationCore,
  updateRecordCore,
  getRecordCore,
  getRecordsCore,
  getFirstRecordDateCore,
} from "../lib/db-core"
import { getDosesForDate, getDaySegments, parseDateKey, isScheduledOn } from "../lib/schedule"
import { normalizeMedColor, resolveMedColor, MED_COLORS } from "../theme/medColors"
import { symbolForIcon } from "../theme/icons"
import { renderHook } from "@testing-library/react-native"
import { useMedicationForm } from "../hooks/useMedicationForm"

jest.mock("../lib/i18n", () => ({
  t: (key, opts) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  getCurrentLocale: () => "en",
}))

// expo-sqlite's sync API, on top of node:sqlite
function openDb() {
  const raw = new DatabaseSync(":memory:")
  const norm = (params = []) => params.map((p) => (p === undefined ? null : p))
  return {
    raw,
    execSync: (sql) => raw.exec(sql),
    runSync: (sql, params) => {
      const r = raw.prepare(sql).run(...norm(params))
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: r.changes }
    },
    getAllSync: (sql, params) => raw.prepare(sql).all(...norm(params)),
    getFirstSync: (sql, params) => raw.prepare(sql).get(...norm(params)) ?? null,
    withTransactionSync: (cb) => {
      raw.exec("BEGIN")
      try {
        const out = cb()
        raw.exec("COMMIT")
        return out
      } catch (e) {
        raw.exec("ROLLBACK")
        throw e
      }
    },
  }
}

// Rows exactly as v1.0.x stored them (JSON text columns, legacy colors).
const V1_MEDS = [
  {
    name: "Minoxidil",
    dosage: "2 pills",
    frequency: "2x Daily",
    times: ["Morning", "Night"],
    color: "#FF6B6B",
    icon: "Pill",
    keys: ["med_abc123xyz_0", "med_abc123xyz_1"],
    type: "daily",
    config: { startDate: "2025-01-10" },
    notificationEnabled: 1,
    notificationTimes: { Morning: "7:45 AM" },
  },
  {
    name: "Custom times",
    dosage: "0.5 pills",
    frequency: "Custom",
    times: ["9:30 AM", "Time", "After Meal"],
    color: "#F1C40F",
    icon: "Capsule",
    keys: ["med_k1_0", "med_k1_1", "med_k1_2"],
    type: "daily",
    config: {},
    notificationEnabled: 0,
    notificationTimes: {},
  },
  {
    name: "Antibiotic",
    dosage: "500 mg",
    frequency: "1x Daily",
    times: ["Morning"],
    color: "#3498DB",
    icon: "Tablet",
    keys: ["med_ab_0"],
    type: "course",
    config: { startDate: "2025-03-01", courseDuration: "10", durationMode: "days" },
    notificationEnabled: 0,
    notificationTimes: {},
  },
  {
    name: "Seed-style",
    dosage: "1000IU",
    frequency: "1x Daily",
    times: ["Morning"],
    color: "#4ECDC4",
    icon: "Sun",
    keys: ["vitamind_morning"],
    type: "daily",
    config: {},
    notificationEnabled: 0,
    notificationTimes: {},
  },
]

function insertV1(db, med) {
  db.runSync(
    "INSERT INTO medications (name, dosage, frequency, times, color, icon, keys, type, config, notificationEnabled, notificationTimes) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    [
      med.name,
      med.dosage,
      med.frequency,
      JSON.stringify(med.times),
      med.color,
      med.icon,
      JSON.stringify(med.keys),
      med.type,
      JSON.stringify(med.config),
      med.notificationEnabled,
      JSON.stringify(med.notificationTimes),
    ],
  )
}

function seededDb() {
  const db = openDb()
  initDatabaseCore(db)
  V1_MEDS.forEach((m) => insertV1(db, m))
  // v1 wrote one row per day: { [doseKey]: true|false }
  updateRecordCore(db, "2025-03-02", "med_abc123xyz_0", true)
  updateRecordCore(db, "2025-03-02", "med_abc123xyz_1", false)
  updateRecordCore(db, "2025-03-02", "med_k1_0", true)
  updateRecordCore(db, "2025-03-02", "med_ab_0", true)
  return db
}

describe("upgrading from v1.0.x", () => {
  it("migrates the oldest schema without losing rows", () => {
    const db = openDb()
    // Pre-migration layout: no type/config/notification columns, no version table
    db.execSync(`
      CREATE TABLE medications (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
        dosage TEXT, frequency TEXT, times TEXT, color TEXT, icon TEXT, keys TEXT);
      CREATE TABLE records (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL UNIQUE,
        data TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
      INSERT INTO medications (name, dosage, frequency, times, color, icon, keys)
        VALUES ('Old', '1 pill', '1x Daily', '["Morning"]', '#FF6B6B', 'Pill', '["med_old_0"]');
      INSERT INTO records (date, data) VALUES ('2024-12-01', '{"med_old_0":true}');
    `)
    initDatabaseCore(db)
    initDatabaseCore(db) // runs on every launch; must be idempotent

    const [med] = getMedicationsCore(db)
    expect(med).toMatchObject({ name: "Old", type: "daily", keys: ["med_old_0"] })
    expect(med.notificationEnabled).toBe(false)
    expect(getRecordCore(db, "2024-12-01").data).toEqual({ med_old_0: true })
    expect(getDosesForDate([med], new Date(2024, 11, 1)).map((d) => d.key)).toEqual(["med_old_0"])
  })

  it("reads v1 checkmarks for the same doses", () => {
    const db = seededDb()
    const meds = getMedicationsCore(db)
    const day = parseDateKey("2025-03-02")
    const record = getRecordCore(db, "2025-03-02")

    const doses = getDosesForDate(meds, day)
    const taken = doses.filter((d) => record.data[d.key] === true).map((d) => d.key)
    expect(taken.sort()).toEqual(["med_ab_0", "med_abc123xyz_0", "med_k1_0"])
    // every stored key maps to a dose: nothing orphaned
    expect(doses.map((d) => d.key).sort()).toEqual(meds.flatMap((m) => m.keys).sort())
    expect(getDaySegments(meds, record, day).filter((s) => s.completed)).toHaveLength(3)
    expect(Object.keys(getRecordsCore(db, "2025-03-01", "2025-03-31"))).toEqual(["2025-03-02"])
  })

  it("finds the first recorded day, where History starts", () => {
    const db = openDb()
    initDatabaseCore(db)
    expect(getFirstRecordDateCore(db)).toBeNull()
    updateRecordCore(db, "2025-06-10", "med_a_0", true)
    updateRecordCore(db, "2024-11-03", "med_a_0", true)
    expect(getFirstRecordDateCore(db)).toBe("2024-11-03")
  })

  it("keeps v1 schedules (custom times, placeholders, courses)", () => {
    const meds = getMedicationsCore(seededDb())
    const custom = getDosesForDate([meds[1]], new Date(2025, 5, 1))
    expect(custom.map((d) => d.slot)).toEqual(["Time", "After Meal", "9:30 AM"])
    const course = meds[2]
    expect(isScheduledOn(course, new Date(2025, 2, 10))).toBe(true)
    expect(isScheduledOn(course, new Date(2025, 2, 11))).toBe(false)
  })

  it("draws every v1 color and icon", () => {
    for (const med of getMedicationsCore(seededDb())) {
      const shown = resolveMedColor(med.color, "light")
      expect(MED_COLORS.map((c) => c.light)).toContain(shown)
      expect(normalizeMedColor(med.color)).toBe(shown)
      expect(symbolForIcon(med.icon)).toEqual(expect.any(String))
    }
  })

  it("re-saves an untouched v1 medication byte-for-byte (except color)", async () => {
    const db = seededDb()
    const meds = getMedicationsCore(db)
    expect(meds).toHaveLength(V1_MEDS.length)

    for (const med of meds) {
      const before = db.getFirstSync("SELECT * FROM medications WHERE id = ?", [med.id])
      const { result } = await renderHook(() => useMedicationForm(med))
      const { form, getFinalDosage } = result.current
      // Same merge the edit screen does on Save
      updateMedicationCore(db, { ...med, ...form, dosage: getFinalDosage() })
      const after = db.getFirstSync("SELECT * FROM medications WHERE id = ?", [med.id])
      expect({ ...after, color: before.color }).toEqual(before)
    }
  })
})
