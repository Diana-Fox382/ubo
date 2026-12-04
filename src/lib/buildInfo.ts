/**
 * Human-readable build label shown at the bottom of the screen, so it is easy
 * to check on the phone that the newest version has loaded.
 * Example: "версия 1a2b3c4 · 04.12.2026 10:30 UTC"
 */
export function formatBuildInfo(sha: string, isoTime: string): string {
  const d = new Date(isoTime)
  if (Number.isNaN(d.getTime())) return `версия ${sha}`
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`
  const time = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
  return `версия ${sha} · ${date} ${time} UTC`
}
