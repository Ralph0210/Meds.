import { DatabaseSync } from "node:sqlite"

// expo-sqlite's sync API, on top of node:sqlite
export function openDb() {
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
