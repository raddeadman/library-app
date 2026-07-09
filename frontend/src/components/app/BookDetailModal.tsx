import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Book } from '@/data/books'
import { coverUrl } from '@/data/books'
import { useBooksControllerFindByIsbn } from '@/lib/api/generated/books/books'
import { useBorrowedControllerLend } from '@/lib/api/generated/borrowed/borrowed'
import type { BookAvailabilityDto } from '@/lib/api/generated/models'
import { useUsersControllerFindBorrowers } from '@/lib/api/generated/users/users'
import { ApiError } from '@/lib/custom-fetch'

const lendSchema = z.object({
  userId: z.string().min(1, 'Select a borrower'),
  borrowPeriod: z.number().int().min(1, 'Must be at least 1 day'),
})

type LendFormValues = z.infer<typeof lendSchema>

interface BookDetailModalProps {
  book: Book
  onClose: () => void
  session: { roles: string[] }
}

export function BookDetailModal({ book, onClose, session }: BookDetailModalProps) {
  const canLend = session.roles.includes('LIBRARIAN') || session.roles.includes('ADMIN')

  const {
    data: status,
    error: statusQueryError,
    isLoading: loadingStatus,
    refetch: refetchStatus,
  } = useBooksControllerFindByIsbn<BookAvailabilityDto, unknown>(book.isbn)
  const statusError = statusQueryError instanceof ApiError ? statusQueryError.message : null

  const { data: borrowers = [] } = useUsersControllerFindBorrowers({ query: { enabled: canLend } })

  const [lendError, setLendError] = useState<string | null>(null)
  const [lendSuccess, setLendSuccess] = useState(false)
  const lendMutation = useBorrowedControllerLend()

  const form = useForm<LendFormValues>({
    resolver: zodResolver(lendSchema),
    defaultValues: { userId: '', borrowPeriod: 14 },
  })

  async function onLend(values: LendFormValues) {
    if (!status) return
    setLendError(null)
    setLendSuccess(false)
    try {
      await lendMutation.mutateAsync({
        data: { bookId: status.id, userId: values.userId, borrowPeriod: values.borrowPeriod },
      })
      setLendSuccess(true)
      form.reset({ userId: '', borrowPeriod: 14 })
      refetchStatus()
    } catch (err) {
      setLendError(err instanceof ApiError ? err.message : 'Could not lend this book')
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
          <form onSubmit={form.handleSubmit(onLend)} className="mt-5 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Lend this book</p>

            <Field>
              <FieldLabel className="text-xs text-stone-400" htmlFor="borrower">
                Borrower
              </FieldLabel>
              <Controller
                control={form.control}
                name="userId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(value) => field.onChange(value ?? '')}>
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
                )}
              />
              <FieldError errors={[form.formState.errors.userId]} />
            </Field>

            <Field>
              <FieldLabel className="text-xs text-stone-400" htmlFor="period">
                Borrow period (days)
              </FieldLabel>
              <Input
                id="period"
                type="number"
                min={1}
                {...form.register('borrowPeriod', { valueAsNumber: true })}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
              />
              <FieldError errors={[form.formState.errors.borrowPeriod]} />
            </Field>

            <Button
              type="submit"
              disabled={lendMutation.isPending || !borrowers.length}
              className="h-auto w-full bg-red-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700"
            >
              {lendMutation.isPending ? 'Lending…' : 'Lend book'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
