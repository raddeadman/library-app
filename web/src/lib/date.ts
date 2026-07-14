export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function startOfDay(date: Date): Date {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

export function diffInDays(from: Date, to: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / msPerDay)
}

/** The date a borrowed record is due: `dateBorrowed` plus its `borrowPeriod` (in days). */
export function dueDateOf(record: { dateBorrowed: string; borrowPeriod: number }): Date {
  return addDays(new Date(record.dateBorrowed), record.borrowPeriod)
}
