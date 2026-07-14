import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import { Skeleton } from '@/components/ui/skeleton'
import { addDays, startOfDay } from '@/lib/date'
import { useBorrowedControllerFindAll } from '@/lib/api/generated/borrowed/borrowed'
import type { BorrowedRecordDto } from '@/lib/api/generated/models'
import { ApiError } from '@/lib/custom-fetch'
import { Match, Switch } from '@/lib/control-flow'

interface DueEntry {
  record: BorrowedRecordDto
  dueDate: Date
}

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
}

const DUE_MODIFIER_CLASS =
  "relative after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-amber-400 after:content-['']"
const OVERDUE_MODIFIER_CLASS =
  "relative after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-red-500 after:content-['']"

export function CalendarPage() {
  const {
    data,
    isLoading: loading,
    error: queryError,
  } = useBorrowedControllerFindAll()
  const borrows = data?.items ?? []
  const error = queryError instanceof ApiError ? queryError.message : queryError ? 'Failed to load borrow list' : null

  const today = useMemo(() => startOfDay(new Date()), [])
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(today)

  const dueEntries = useMemo<DueEntry[]>(
    () =>
      borrows
        .filter((b) => !b.returnedAt)
        .map((b) => ({ record: b, dueDate: startOfDay(addDays(new Date(b.dateBorrowed), b.borrowPeriod)) })),
    [borrows],
  )

  const dueDates = useMemo(() => dueEntries.filter((e) => e.dueDate >= today).map((e) => e.dueDate), [dueEntries, today])
  const overdueDates = useMemo(
    () => dueEntries.filter((e) => e.dueDate < today).map((e) => e.dueDate),
    [dueEntries, today],
  )

  const selectedEntries = useMemo(
    () => (selectedDay ? dueEntries.filter((e) => e.dueDate.toDateString() === selectedDay.toDateString()) : []),
    [dueEntries, selectedDay],
  )

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-[#241a10]">
      <div aria-hidden className="tablet-texture pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto w-full max-w-3xl px-6 pt-10 pb-24 sm:pt-14">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-400 transition hover:text-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to the reading room
        </Link>

        <h1 className="font-display mt-6 bg-gradient-to-b from-amber-100 to-amber-200/70 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
          Due &amp; Returns Calendar
        </h1>
        <p className="mt-2 text-sm text-stone-400">
          <span className="mr-1 inline-block size-1.5 rounded-full bg-amber-400 align-middle" /> due
          <span className="mr-1 ml-3 inline-block size-1.5 rounded-full bg-red-500 align-middle" /> overdue
        </p>

        <Switch>
          <Match when={loading}>
            <div className="mt-8 space-y-3">
              <Skeleton className="h-16 w-full bg-amber-50/5" />
              <Skeleton className="h-64 w-full bg-amber-50/5" />
            </div>
          </Match>
          <Match when={error}>
            <p className="mt-8 text-sm text-red-400">{error}</p>
          </Match>
          <Match when={true}>
          <div className="mt-8 flex flex-col gap-6 sm:flex-row">
            <div className="rounded-2xl border border-amber-100/10 bg-amber-50/5 p-2">
              <Calendar
                mode="single"
                selected={selectedDay}
                onSelect={setSelectedDay}
                modifiers={{ due: dueDates, overdue: overdueDates }}
                modifiersClassNames={{ due: DUE_MODIFIER_CLASS, overdue: OVERDUE_MODIFIER_CLASS }}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
                {selectedDay ? formatDate(selectedDay) : 'Select a day'}
              </p>
              {selectedEntries.length === 0 ? (
                <p className="mt-3 text-sm text-stone-500">Nothing due this day.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {selectedEntries.map(({ record, dueDate }) => (
                    <li
                      key={record.id}
                      className="flex flex-col gap-2 rounded-2xl border border-amber-100/10 bg-amber-50/5 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-stone-100">{record.book.title}</p>
                        <p className="text-xs text-stone-400">{record.user?.name ?? 'Unknown borrower'}</p>
                      </div>
                      <Badge className={dueDate < today ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400'}>
                        {dueDate < today ? 'Overdue' : 'Due'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          </Match>
        </Switch>
      </div>
    </div>
  )
}
