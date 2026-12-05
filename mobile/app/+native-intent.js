import { BACKUP_EXTENSION } from "../lib/backup-core"

/**
 * A backup file tapped in Files or AirDrop opens the app with a file:// URL.
 * Send it to the backup screen to restore; every other link passes through.
 */
export function redirectSystemPath({ path }) {
  try {
    if (
      typeof path === "string" &&
      path.startsWith("file://") &&
      path.toLowerCase().endsWith(`.${BACKUP_EXTENSION}`)
    ) {
      return `/backup?file=${encodeURIComponent(path)}`
    }
  } catch {}
  return path
}
