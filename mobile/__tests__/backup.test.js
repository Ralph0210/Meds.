/**
 * Backup file: a round trip must give back the same database, old data must
 * restore unchanged, and a merge must never lose or untake a dose.
 */
import { openDb } from "../test-utils/sqlite"
import {
  initDatabaseCore,
  addMedicationCore,
  getMedicationsCore,
  updateRecordCore,
  getRecordCore,
} from "../lib/db-core"
import {
  makeBackupCore,
  parseBackup,
  restoreBackupCore,
  summarizeBackup,
  BACKUP_VERSION,
} from "../lib/backup-core"
import { getDosesForDate, parseDateKey, SKIPPED } from "../lib/schedule"

const freshDb = () => {
  const db = openDb()
  initDatabaseCore(db)
  return db
}

const dump = (db) => ({
  medications: db.raw.prepare("SELECT * FROM medications ORDER BY id").all(),
  records: db.raw.prepare("SELECT date, data FROM records ORDER BY date").all(),
})

// A phone's worth of data: a v1-style row, a course, a skipped dose.
function seeded() {
  const db = freshDb()
  db.runSync(
    `INSERT INTO medications (name, dosage, frequency, times, color, icon, keys)
     VALUES ('Minoxidil', '2 pills', '2x Daily', '["Morning","Night"]', '#FF6B6B', 'Pill', '["med_k1_0","med_k1_1"]')`,
  )
  addMedicationCore(db, {
    name: "Antibiotics",
    dosage: "1 pill",
    frequency: "1x Daily",
    times: ["8:30 AM"],
    color: "#659466",
    icon: "Capsule",
    keys: ["med_ab_0"],
    type: "course",
    config: { courseDuration: 10, startDate: "2025-03-01" },
    notificationEnabled: true,
    notificationTimes: {},
  })
  updateRecordCore(db, "2025-03-01", "med_k1_0", true)
  updateRecordCore(db, "2025-03-01", "med_ab_0", true)
  updateRecordCore(db, "2025-03-02", "med_k1_1", SKIPPED)
  return db
}

const roundTrip = (backup) => {
  const parsed = parseBackup(JSON.stringify(backup))
  expect(parsed.ok).toBe(true)
  return parsed.backup
}

describe("backup file", () => {
  it("restores byte for byte into an empty database", () => {
    const source = seeded()
    const backup = roundTrip(makeBackupCore(source, { appVersion: "1.1.0" }))

    const target = freshDb()
    const result = restoreBackupCore(target, backup, "replace")
    expect(result).toEqual({ added: 2, matched: 0, days: 2 })
    expect(dump(target)).toEqual(dump(source))
  })

  it("replace wipes what was there", () => {
    const target = freshDb()
    addMedicationCore(target, { name: "Old", times: ["Morning"], keys: ["old_0"] })
    updateRecordCore(target, "2024-01-01", "old_0", true)

    const source = seeded()
    restoreBackupCore(target, roundTrip(makeBackupCore(source)), "replace")
    expect(dump(target)).toEqual(dump(source))
  })

  it("keeps history lined up with its doses after a restore", () => {
    const target = freshDb()
    restoreBackupCore(target, roundTrip(makeBackupCore(seeded())), "replace")
    const meds = getMedicationsCore(target)
    const day = parseDateKey("2025-03-01")
    const record = getRecordCore(target, "2025-03-01")
    const taken = getDosesForDate(meds, day).filter((d) => record.data[d.key] === true)
    expect(taken.map((d) => d.key).sort()).toEqual(["med_ab_0", "med_k1_0"])
    expect(getRecordCore(target, "2025-03-02").data).toEqual({ med_k1_1: SKIPPED })
  })

  it("merge adds new medications and joins history of matching ones", () => {
    const backup = roundTrip(makeBackupCore(seeded()))

    // This phone already has Minoxidil (same name and times, other keys)
    const target = freshDb()
    addMedicationCore(target, {
      name: "minoxidil ",
      times: ["Morning", "Night"],
      keys: ["here_0", "here_1"],
    })
    updateRecordCore(target, "2025-03-01", "here_0", false)
    updateRecordCore(target, "2025-03-02", "here_1", true)

    const result = restoreBackupCore(target, backup, "merge")
    expect(result).toMatchObject({ added: 1, matched: 1 })

    const meds = getMedicationsCore(target)
    expect(meds.map((m) => m.name)).toEqual(["minoxidil ", "Antibiotics"])
    // Backup's Minoxidil dose landed on this phone's key; taken wins
    expect(getRecordCore(target, "2025-03-01").data).toEqual({
      here_0: true,
      med_ab_0: true,
    })
    // Taken here, skipped in the backup: stays taken
    expect(getRecordCore(target, "2025-03-02").data).toEqual({ here_1: true })
  })

  it("merging the same backup twice changes nothing the second time", () => {
    const backup = roundTrip(makeBackupCore(seeded()))
    const target = freshDb()
    restoreBackupCore(target, backup, "merge")
    const once = dump(target)
    expect(restoreBackupCore(target, backup, "merge")).toMatchObject({ added: 0, matched: 2 })
    expect(dump(target)).toEqual(once)
  })

  it("leaves the database untouched when a restore fails midway", () => {
    const target = seeded()
    const before = dump(target)
    const backup = roundTrip(makeBackupCore(seeded()))
    backup.records.push({ date: "2025-03-01", data: "{}" }) // duplicate date: UNIQUE fails
    expect(() => restoreBackupCore(target, backup, "replace")).toThrow()
    expect(dump(target)).toEqual(before)
  })

  it("refuses files that aren't backups, and newer versions", () => {
    expect(parseBackup("not json")).toEqual({ ok: false, reason: "notBackup" })
    expect(parseBackup(JSON.stringify({ medications: [] }))).toEqual({
      ok: false,
      reason: "notBackup",
    })
    const newer = { ...makeBackupCore(seeded()), schemaVersion: BACKUP_VERSION + 1 }
    expect(parseBackup(JSON.stringify(newer))).toEqual({ ok: false, reason: "newer" })
  })

  it("restores a backup with fields it doesn't know, and summarizes it", () => {
    const backup = makeBackupCore(seeded(), { now: new Date("2026-12-04T10:00:00Z") })
    backup.somethingNew = { future: true }
    backup.medications[0].futureColumn = "ignored"
    const parsed = roundTrip(backup)
    const target = freshDb()
    restoreBackupCore(target, parsed, "replace")
    expect(getMedicationsCore(target)).toHaveLength(2)
    expect(summarizeBackup(parsed)).toEqual({
      medications: 2,
      days: 2,
      firstDate: "2025-03-01",
      lastDate: "2025-03-02",
      exportedAt: "2026-12-04T10:00:00.000Z",
    })
  })
})
