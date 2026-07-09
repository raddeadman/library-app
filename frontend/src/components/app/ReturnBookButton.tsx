import { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { getMyBorrows, returnBorrow } from '@/lib/api'
import type { BorrowRecord } from '@/lib/api'

function dueDate(dateBorrowed: string, borrowPeriod: number): string {
  const due = new Date(dateBorrowed)
  due.setDate(due.getDate() + borrowPeriod)
  return due.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

interface ReturnBookButtonProps {
  token: string
}

export function ReturnBookButton({ token }: ReturnBookButtonProps) {
  const [open, setOpen] = useState(false)
  const [borrows, setBorrows] = useState<BorrowRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [returningId, setReturningId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    setError(null)
    getMyBorrows(token)
      .then((all) => setBorrows(all.filter((b) => !b.returnedAt)))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load your borrows'))
      .finally(() => setLoading(false))
  }, [open, token])

  async function handleReturn(borrowId: string) {
    setReturningId(borrowId)
    setError(null)
    try {
      await returnBorrow(token, borrowId)
      setBorrows((prev) => prev.filter((b) => b.id !== borrowId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not return this book')
    } finally {
      setReturningId(null)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Return a book"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-red-800 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_10px_35px_rgba(122,32,32,0.5)] transition hover:bg-red-700 hover:shadow-[0_10px_40px_rgba(122,32,32,0.65)] active:scale-95"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
        </svg>
        Return a book
      </button>

      {open && (
        <Modal onClose={() => setOpen(false)} labelledBy="return-book-title">
          <h2 id="return-book-title" className="font-display text-lg font-bold text-amber-50">
            Return a book
          </h2>

          <div className="mt-4">
            {loading && <p className="text-sm text-stone-400">Loading your borrows…</p>}
            {error && <p className="text-sm text-red-400">{error}</p>}

            {!loading && borrows.length === 0 && (
              <p className="mt-2 text-sm text-stone-500">You have no books out right now.</p>
            )}

            <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {borrows.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-100/10 bg-amber-50/5 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-100">{b.book.title}</p>
                    <p className="text-xs text-stone-500">Due {dueDate(b.dateBorrowed, b.borrowPeriod)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReturn(b.id)}
                    disabled={returningId === b.id}
                    className="flex-shrink-0 rounded-lg bg-amber-50/10 px-3 py-1.5 text-xs font-medium text-stone-100 transition hover:bg-amber-50/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {returningId === b.id ? 'Returning…' : 'Return'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Modal>
      )}
    </>
  )
}
