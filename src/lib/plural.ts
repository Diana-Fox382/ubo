/** Russian plural form: plural(5, ['минута', 'минуты', 'минут']) → 'минут'. */
export function plural(n: number, forms: [one: string, few: string, many: string]): string {
  const abs = Math.abs(Math.trunc(n))
  const mod10 = abs % 10
  const mod100 = abs % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

/** "30 минут", "1 минута", "меньше минуты". */
export function minutesText(ms: number): string {
  const min = Math.round(ms / 60_000)
  if (min < 1) return 'меньше минуты'
  return `${min} ${plural(min, ['минута', 'минуты', 'минут'])}`
}
