import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { Skeleton } from 'boneyard-js/react'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { useBorrowedControllerFindAll } from '@/lib/api/generated/borrowed/borrowed'
import type { BorrowedRecordDto } from '@/lib/api/generated/models'
import { ApiError } from '@/lib/custom-fetch'

const MAX_TOP_BOOKS = 8

function monthKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
}

function buildLoansOverTime(borrows: BorrowedRecordDto[]) {
  const counts = new Map<string, number>()
  for (const b of borrows) {
    const key = monthKey(b.dateBorrowed)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => ({ month: monthLabel(key), loans: count }))
}

function buildMostBorrowed(borrows: BorrowedRecordDto[]) {
  const counts = new Map<string, number>()
  for (const b of borrows) {
    counts.set(b.book.title, (counts.get(b.book.title) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort(([, a], [, b]) => b - a)
    .slice(0, MAX_TOP_BOOKS)
    .map(([title, count]) => ({ title, loans: count }))
}

const loansChartConfig = {
  loans: { label: 'Loans', color: 'var(--chart-1)' },
} satisfies ChartConfig

const topBooksChartConfig = {
  loans: { label: 'Loans', color: 'var(--chart-2)' },
} satisfies ChartConfig

// Rendered only while boneyard's capture browser snapshots these charts
// (the real borrow-history query can't resolve during that pass).
const FIXTURE_LOANS_OVER_TIME = [
  { month: 'Jan 26', loans: 4 },
  { month: 'Feb 26', loans: 7 },
  { month: 'Mar 26', loans: 5 },
]

const FIXTURE_MOST_BORROWED = [
  { title: 'Sample Title One', loans: 6 },
  { title: 'Sample Title Two', loans: 4 },
  { title: 'Sample Title Three', loans: 2 },
]

export function StatsPage() {
  const {
    data: borrows = [],
    isLoading: loading,
    error: queryError,
  } = useBorrowedControllerFindAll<BorrowedRecordDto[], unknown>()
  const error = queryError instanceof ApiError ? queryError.message : queryError ? 'Failed to load borrow history' : null

  const loansOverTime = useMemo(() => buildLoansOverTime(borrows), [borrows])
  const mostBorrowed = useMemo(() => buildMostBorrowed(borrows), [borrows])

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
          Library Stats
        </h1>

        {error && <p className="mt-8 text-sm text-red-400">{error}</p>}

        {!error && (
          <div className="mt-8 space-y-8">
            <section className="rounded-2xl border border-amber-100/10 bg-amber-50/5 p-4">
              <h2 className="text-sm font-medium text-stone-300">Loans over time</h2>
              <Skeleton
                name="stats-loans-chart"
                loading={loading}
                className="mt-4 block"
                fallback={<div className="h-64 w-full rounded-xl bg-amber-50/5" />}
                fixture={
                  <ChartContainer config={loansChartConfig} className="aspect-auto h-64 w-full">
                    <BarChart data={FIXTURE_LOANS_OVER_TIME}>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={28} />
                      <Bar dataKey="loans" fill="var(--color-loans)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                }
              >
                {loansOverTime.length === 0 ? (
                  <p className="text-sm text-stone-500">No loan history yet.</p>
                ) : (
                  <ChartContainer config={loansChartConfig} className="aspect-auto h-64 w-full">
                    <BarChart data={loansOverTime}>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={28} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="loans" fill="var(--color-loans)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                )}
              </Skeleton>
            </section>

            <section className="rounded-2xl border border-amber-100/10 bg-amber-50/5 p-4">
              <h2 className="text-sm font-medium text-stone-300">Most-borrowed books</h2>
              <Skeleton
                name="stats-top-books-chart"
                loading={loading}
                className="mt-4 block"
                fallback={<div className="h-32 w-full rounded-xl bg-amber-50/5" />}
                fixture={
                  <ChartContainer config={topBooksChartConfig} className="aspect-auto w-full" style={{ height: '120px' }}>
                    <BarChart data={FIXTURE_MOST_BORROWED} layout="vertical" margin={{ left: 12 }}>
                      <CartesianGrid horizontal={false} stroke="var(--border)" />
                      <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
                      <YAxis dataKey="title" type="category" tickLine={false} axisLine={false} width={140} />
                      <Bar dataKey="loans" fill="var(--color-loans)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                }
              >
                {mostBorrowed.length === 0 ? (
                  <p className="text-sm text-stone-500">No loan history yet.</p>
                ) : (
                  <ChartContainer
                    config={topBooksChartConfig}
                    className="aspect-auto w-full"
                    style={{ height: `${Math.max(mostBorrowed.length * 36, 120)}px` }}
                  >
                    <BarChart data={mostBorrowed} layout="vertical" margin={{ left: 12 }}>
                      <CartesianGrid horizontal={false} stroke="var(--border)" />
                      <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
                      <YAxis
                        dataKey="title"
                        type="category"
                        tickLine={false}
                        axisLine={false}
                        width={140}
                        tick={{ fill: 'var(--muted-foreground)' }}
                        tickFormatter={(value: string) => (value.length > 20 ? `${value.slice(0, 20)}…` : value)}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="loans" fill="var(--color-loans)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                )}
              </Skeleton>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
