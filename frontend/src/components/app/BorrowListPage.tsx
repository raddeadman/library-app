import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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

interface BorrowListPageProps {
  token: string
}

export function BorrowListPage({ token }: BorrowListPageProps) {
  const [borrows, setBorrows] = useState<BorrowRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getAllBorrows(token)
      .then(setBorrows)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load borrow list'))
      .finally(() => setLoading(false))
  }, [token])

  const activeCount = borrows.filter((b) => !b.returnedAt).length

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-[#05060a]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_-10%,rgba(129,90,255,0.22),transparent_60%),radial-gradient(60%_50%_at_100%_110%,rgba(56,189,248,0.14),transparent_60%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-3xl px-6 pt-10 pb-24 sm:pt-14">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to carousel
        </Link>

        <div className="mt-6 flex items-baseline justify-between">
          <h1 className="bg-gradient-to-b from-white to-white/60 bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">
            Borrow list
          </h1>
          <span className="text-sm text-slate-500">{activeCount} active</span>
        </div>

        <div className="mt-8">
          {loading && <p className="text-sm text-slate-400">Loading…</p>}
          {error && <p className="text-sm text-rose-400">{error}</p>}
          {!loading && !error && borrows.length === 0 && (
            <p className="text-sm text-slate-500">No borrow records yet.</p>
          )}

          <ul className="space-y-3">
            {borrows.map((b) => (
              <li
                key={b.id}
                className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-base font-medium text-slate-100">{b.book.title}</p>
                  <p className="text-sm text-slate-400">{b.book.author}</p>
                </div>
                <div className="flex flex-col gap-1 text-sm sm:items-end">
                  <span className="text-slate-200">{b.user?.name ?? 'Unknown borrower'}</span>
                  {b.user?.phone && <span className="text-slate-500">{b.user.phone}</span>}
                  <span
                    className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                      b.returnedAt ? 'bg-slate-700/50 text-slate-400' : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {b.returnedAt ? `Returned ${formatDate(b.returnedAt)}` : `Due ${dueDate(b.dateBorrowed, b.borrowPeriod)}`}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
