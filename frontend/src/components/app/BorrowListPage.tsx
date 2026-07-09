import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { getAllBorrows } from '@/lib/api'
import type { BorrowRecord } from '@/lib/api'

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function dueDate(dateBorrowed: string, borrowPeriod: number): string {
  const due = new Date(dateBorrowed)
  due.setDate(due.getDate() + borrowPeriod)
  return formatDate(due.toISOString())
}

export function BorrowListPage() {
  const [borrows, setBorrows] = useState<BorrowRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getAllBorrows()
      .then(setBorrows)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load borrow list'))
      .finally(() => setLoading(false))
  }, [])

  const activeCount = borrows.filter((b) => !b.returnedAt).length

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-[#241a10]">
      <div
        aria-hidden
        className="tablet-texture pointer-events-none absolute inset-0"
      />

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

        <div className="mt-6 flex items-baseline justify-between">
          <h1 className="font-display bg-gradient-to-b from-amber-100 to-amber-200/70 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Circulation Desk
          </h1>
          <span className="text-sm text-stone-500">{activeCount} active</span>
        </div>

        <div className="mt-8">
          {loading && (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full bg-amber-50/5" />
              <Skeleton className="h-16 w-full bg-amber-50/5" />
              <Skeleton className="h-16 w-full bg-amber-50/5" />
            </div>
          )}
          {error && <p className="text-sm text-red-400">{error}</p>}
          {!loading && !error && borrows.length === 0 && (
            <p className="text-sm text-stone-500">No borrow records yet.</p>
          )}

          <ul className="space-y-3">
            {borrows.map((b) => (
              <li
                key={b.id}
                className="flex flex-col gap-3 rounded-2xl border border-amber-100/10 bg-amber-50/5 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-base font-medium text-stone-100">{b.book.title}</p>
                  <p className="text-sm text-stone-400">{b.book.author}</p>
                </div>
                <div className="flex flex-col gap-1 text-sm sm:items-end">
                  <span className="text-stone-200">{b.user?.name ?? 'Unknown borrower'}</span>
                  {b.user?.phone && <span className="text-stone-500">{b.user.phone}</span>}
                  <Badge
                    className={
                      b.returnedAt
                        ? 'bg-stone-700/50 text-stone-400'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }
                  >
                    {b.returnedAt ? `Returned ${formatDate(b.returnedAt)}` : `Due ${dueDate(b.dateBorrowed, b.borrowPeriod)}`}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
