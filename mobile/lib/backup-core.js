/**
 * Backup file: everything in the database, as one JSON file, and back.
 *
 * Rows are copied exactly as stored (JSON text columns included), so a
 * restore puts back the same bytes and history keeps lining up with its
 * medications. Takes the database as an argument so tests can run it on a
 * real SQLite database.
 *
 * Format rules: a field added later must be optional, so older backups still
 * restore. Bump BACKUP_VERSION only when an older app would read a newer file
 * wrongly; that app then says to update instead of guessing.
 */

export const BACKUP_VERSION = 1
export const BACKUP_APP = "Meds."
export const BACKUP_EXTENSION = "medsbackup"
// Checked before reading, so a huge file can't use up the phone's memory.
export const MAX_BACKUP_BYTES = 20 * 1000 * 1000

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

/** Every column of a table, in order. */
const columnsOf = (db, table) =>
  db.getAllSync(`PRAGMA table_info(${table})`).map((c) => c.name)

/** The whole database as a backup object. */
export function makeBackupCore(db, { appVersion = null, now = new Date() } = {}) {
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    appVersion,
    medications: db.getAllSync("SELECT * FROM medications ORDER BY id"),
    records: db
      .getAllSync("SELECT date, data, created_at FROM records ORDER BY date")
      .map((r) => ({ date: r.date, data: r.data, created_at: r.created_at })),
  }
}

/** File name for a backup made on `date`. */
export const backupFileName = (dateKey) =>
  `Meds Backup ${dateKey}.${BACKUP_EXTENSION}`

const parseObject = (text) => {
  try {
    const value = JSON.parse(text || "{}")
    return value && typeof value === "object" && !Array.isArray(value) ? value : null
  } catch {
    return null
  }
}

// Text columns may arrive as JSON text (as stored) or, if hand-edited, as
// values; store them as text either way.
const asJsonText = (value) =>
  value == null ? value : typeof value === "string" ? value : JSON.stringify(value)

/**
 * Reads a backup file's text.
 * Returns { ok: true, backup } or { ok: false, reason } where reason is
 * "notBackup" or "newer".
 */
export function parseBackup(text) {
  let raw
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, reason: "notBackup" }
  }
  if (
    !raw ||
    raw.app !== BACKUP_APP ||
    !Array.isArray(raw.medications) ||
    !Array.isArray(raw.records)
  ) {
    return { ok: false, reason: "notBackup" }
  }
  if (!(Number(raw.schemaVersion) >= 1)) return { ok: false, reason: "notBackup" }
  if (raw.schemaVersion > BACKUP_VERSION) return { ok: false, reason: "newer" }

  const medications = raw.medications
    .filter((m) => m && typeof m === "object" && typeof m.name === "string")
    .map((m) => ({
      ...m,
      times: asJsonText(m.times),
      keys: asJsonText(m.keys),
      config: asJsonText(m.config),
      notificationTimes: asJsonText(m.notificationTimes),
    }))
  const records = raw.records
    .filter((r) => r && DATE_KEY.test(r.date))
    .map((r) => ({ ...r, data: asJsonText(r.data) }))
    .filter((r) => parseObject(r.data))

  return { ok: true, backup: { ...raw, medications, records } }
}

/** What a backup holds, for the confirm step. */
export function summarizeBackup(backup) {
  const dates = backup.records.map((r) => r.date).sort()
  return {
    medications: backup.medications.length,
    days: dates.length,
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
    exportedAt: backup.exportedAt ?? null,
  }
}

const keysOf = (med) => {
  const keys = parseObject(`{"k":${med.keys || "[]"}}`)?.k
  return Array.isArray(keys) ? keys : []
}

// Same medication: same name (any case) and the same dose times.
const sameMedKey = (med) => {
  const times = parseObject(`{"t":${med.times || "[]"}}`)?.t ?? []
  return `${String(med.name).trim().toLowerCase()}|${JSON.stringify(times)}`
}

// Taken beats skipped beats anything else: a merge never untakes a dose.
const mergeValue = (a, b) => {
  if (a === true || b === true) return true
  if (a != null && a !== false) return a
  if (b != null && b !== false) return b
  return a ?? b
}

/**
 * Restores a parsed backup in one transaction, so a failure changes nothing.
 * mode "replace": wipe, then restore everything as it was.
 * mode "merge": add medications not already here (same name and times);
 *   for ones that are, their history joins the existing medication. Days on
 *   both sides combine dose by dose.
 * Returns { added, matched, days }.
 */
export function restoreBackupCore(db, backup, mode) {
  return db.withTransactionSync(() => {
    const medColumns = columnsOf(db, "medications")
    const insertMed = (med, keepId) => {
      const cols = medColumns.filter(
        (c) => (keepId || c !== "id") && med[c] !== undefined,
      )
      db.runSync(
        `INSERT INTO medications (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
        cols.map((c) => med[c]),
      )
    }

    if (mode === "replace") {
      db.runSync("DELETE FROM records")
      db.runSync("DELETE FROM medications")
      backup.medications.forEach((med) => insertMed(med, true))
      for (const r of backup.records) {
        db.runSync(
          "INSERT INTO records (date, data, created_at) VALUES (?, ?, COALESCE(?, CURRENT_TIMESTAMP))",
          [r.date, r.data, r.created_at ?? null],
        )
      }
      return { added: backup.medications.length, matched: 0, days: backup.records.length }
    }

    // Merge. A backed-up medication that already exists keeps the existing
    // one; its dose keys are renamed to the existing keys, slot by slot.
    const existing = new Map(
      db
        .getAllSync("SELECT * FROM medications")
        .map((m) => [sameMedKey(m), m]),
    )
    const rename = {}
    let added = 0
    let matched = 0
    for (const med of backup.medications) {
      const twin = existing.get(sameMedKey(med))
      if (twin) {
        const from = keysOf(med)
        const to = keysOf(twin)
        from.forEach((key, i) => {
          if (to[i]) rename[key] = to[i]
        })
        matched++
      } else {
        insertMed(med, false)
        existing.set(sameMedKey(med), med)
        added++
      }
    }

    for (const r of backup.records) {
      const incoming = {}
      for (const [key, value] of Object.entries(parseObject(r.data))) {
        const k = rename[key] ?? key
        incoming[k] = mergeValue(incoming[k], value)
      }
      const row = db.getFirstSync("SELECT data FROM records WHERE date = ?", [r.date])
      if (!row) {
        db.runSync("INSERT INTO records (date, data) VALUES (?, ?)", [
          r.date,
          JSON.stringify(incoming),
        ])
        continue
      }
      const data = parseObject(row.data) ?? {}
      for (const [key, value] of Object.entries(incoming)) {
        data[key] = mergeValue(data[key], value)
      }
      db.runSync("UPDATE records SET data = ? WHERE date = ?", [
        JSON.stringify(data),
        r.date,
      ])
    }
    return { added, matched, days: backup.records.length }
  })
}
