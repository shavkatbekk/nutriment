export const startOfDay = (d) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
export const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime()

/** Sunday-first week containing `d`, as 7 Date objects. */
export const weekOf = (d) => {
  const s = startOfDay(d)
  s.setDate(s.getDate() - s.getDay())
  return Array.from({ length: 7 }, (_, i) => addDays(s, i))
}

export const fmtMonthYear = (d) => d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
export const fmtShortMonth = (d) => d.toLocaleDateString('en-US', { month: 'short' })
export const fmtWeekday = (d) => d.toLocaleDateString('en-US', { weekday: 'short' })
export const fmtTime = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
