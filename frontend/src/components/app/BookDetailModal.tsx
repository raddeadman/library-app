import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Book } from '@/data/books'
import { coverUrl } from '@/data/books'
import { getBookStatus, getBorrowers, lendBook } from '@/lib/api'
import type { BookStatus, Borrower } from '@/lib/api'

interface BookDetailModalProps {
  book: Book
  onClose: () => void
  session: { roles: string[] }
}

export function BookDetailModal({ book, onClose, session }: BookDetailModalProps) {
  const canLend = session.roles.includes('LIBRARIAN') || session.roles.includes('ADMIN')

  const [status, setStatus] = useState<BookStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)

  const [borrowers, setBorrowers] = useState<Borrower[]>([])
  const [selectedBorrowerId, setSelectedBorrowerId] = useState('')
  const [borrowPeriod, setBorrowPeriod] = useState(14)
  const [lendError, setLendError] = useState<string | null>(null)
  const [lendSuccess, setLendSuccess] = useState(false)
  const [lending, setLending] = useState(false)

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true)
    setStatusError(null)
    try {
      const data = await getBookStatus(book.isbn)
      setStatus(data)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to load status')
    } finally {
      setLoadingStatus(false)
    }
  }, [book.isbn])

  useEffect(() => {
    void loadStatus()
    if (canLend) {
      getBorrowers()
        .then(setBorrowers)
        .catch(() => setBorrowers([]))
    }
  }, [loadStatus, canLend])

  async function handleLend(e: FormEvent) {
    e.preventDefault()
    if (!status || !selectedBorrowerId) return

    setLending(true)
    setLendError(null)
    setLendSuccess(false)
    try {
      await lendBook({
        bookId: status.id,
        userId: selectedBorrowerId,
        borrowPeriod,
      })
      setLendSuccess(true)
      await loadStatus()
    } catch (err) {
      setLendError(err instanceof Error ? err.message : 'Could not lend this book')
    } finally {
      setLending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-3xl border border-amber-100/10 bg-[#1c130c] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.6)] sm:max-w-md">
      <div className="flex gap-4">
        <img
          src={coverUrl(book.isbn)}
          alt={`Cover of ${book.title}`}
          className="h-40 w-28 flex-shrink-0 rounded-lg bg-amber-50/5 object-cover shadow-lg"
        />
        <div className="min-w-0">
          <DialogTitle
            render={
              <h2 className="font-display text-lg font-bold leading-snug text-amber-50" />
            }
          >
            {book.title}
          </DialogTitle>
          <p className="mt-1 text-sm text-stone-400">{book.author}</p>
          <a
            href={`https://openlibrary.org/isbn/${book.isbn}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-xs font-medium text-amber-300 underline decoration-amber-500/50 underline-offset-2 transition hover:text-amber-200"
          >
            View on Open Library ↗
          </a>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-amber-100/10 bg-amber-50/5 p-4">
        {loadingStatus && <p className="text-sm text-stone-400">Checking availability…</p>}
        {statusError && <p className="text-sm text-red-400">{statusError}</p>}
        {status && !loadingStatus && (
          <p className="text-sm">
            {status.availableCopies > 0 ? (
              <span className="font-medium text-emerald-400">
                {status.availableCopies} of {status.copies} {status.copies === 1 ? 'copy' : 'copies'} available
              </span>
            ) : (
              <span className="font-medium text-amber-400">
                All {status.copies} {status.copies === 1 ? 'copy is' : 'copies are'} currently borrowed
              </span>
            )}
          </p>
        )}
        {lendSuccess && <p className="mt-2 text-sm text-emerald-400">Lent successfully.</p>}
        {lendError && <p className="mt-2 text-sm text-red-400">{lendError}</p>}
      </div>

      {!canLend && status && status.availableCopies > 0 && (
        <p className="mt-4 text-xs text-stone-500">Ask a librarian to check this out for you.</p>
      )}

      {canLend && status && status.availableCopies > 0 && (
        <form onSubmit={handleLend} className="mt-5 space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Lend this book</p>

          <div>
            <Label className="mb-1 text-xs text-stone-400" htmlFor="borrower">
              Borrower
            </Label>
            <Select value={selectedBorrowerId} onValueChange={(value) => setSelectedBorrowerId(value ?? '')}>
              <SelectTrigger
                id="borrower"
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60 [&_svg]:text-stone-400"
              >
                <SelectValue placeholder={borrowers.length ? 'Select a user…' : 'No borrowers found'} />
              </SelectTrigger>
              <SelectContent className="border-amber-100/10 bg-[#1c130c] text-stone-100">
                {borrowers.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="mb-1 text-xs text-stone-400" htmlFor="period">
              Borrow period (days)
            </Label>
            <Input
              id="period"
              type="number"
              min={1}
              required
              value={borrowPeriod}
              onChange={(e) => setBorrowPeriod(Number(e.target.value))}
              className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
            />
          </div>

          <Button
            type="submit"
            disabled={lending || !borrowers.length}
            className="h-auto w-full bg-red-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700"
          >
            {lending ? 'Lending…' : 'Lend book'}
          </Button>
        </form>
      )}
      </DialogContent>
    </Dialog>
  )
}
