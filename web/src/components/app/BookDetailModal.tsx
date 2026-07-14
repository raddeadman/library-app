import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarIcon, Check, ChevronsUpDown } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Skeleton } from 'boneyard-js/react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { coverUrl } from '@/data/books'
import { addDays, diffInDays, startOfDay } from '@/lib/date'
import { useBooksControllerFindByIsbn } from '@/lib/api/generated/books/books'
import { useBorrowedControllerLend } from '@/lib/api/generated/borrowed/borrowed'
import type { BookAvailabilityDto, BookDto } from '@/lib/api/generated/models'
import { useUsersControllerFindBorrowers } from '@/lib/api/generated/users/users'
import { ApiError } from '@/lib/custom-fetch'
import { Show } from '@/lib/control-flow'
import { useSession } from '@/lib/session'
import { Role } from '@/lib/roles'

const lendSchema = z.object({
  userId: z.string().min(1, 'Select a borrower'),
  dueDate: z.date(),
})

type LendFormValues = z.infer<typeof lendSchema>

const DEFAULT_LOAN_DAYS = 14

export type CatalogBook = BookDto & { isbn: string }

interface BookDetailModalProps {
  book: CatalogBook
  onClose: () => void
}

export function BookDetailModal({ book, onClose }: BookDetailModalProps) {
  const { hasRole } = useSession()
  const canLend = hasRole(Role.LIBRARIAN, Role.ADMIN)
  const [borrowerOpen, setBorrowerOpen] = useState(false)
  const [dueDateOpen, setDueDateOpen] = useState(false)

  const {
    data: status,
    error: statusQueryError,
    isLoading: loadingStatus,
    refetch: refetchStatus,
  } = useBooksControllerFindByIsbn<BookAvailabilityDto, unknown>(book.isbn)
  const statusError = statusQueryError instanceof ApiError ? statusQueryError.message : null

  const { data: borrowers = [] } = useUsersControllerFindBorrowers({ query: { enabled: canLend } })

  const lendMutation = useBorrowedControllerLend<unknown>({
    mutation: {
      onSuccess: () => {
        form.reset({ userId: '', dueDate: addDays(new Date(), DEFAULT_LOAN_DAYS) })
        refetchStatus()
      },
    },
  })

  const form = useForm<LendFormValues>({
    resolver: zodResolver(lendSchema),
    defaultValues: { userId: '', dueDate: addDays(new Date(), DEFAULT_LOAN_DAYS) },
  })

  function onLend(values: LendFormValues) {
    if (!status) return
    const borrowPeriod = Math.max(1, diffInDays(new Date(), values.dueDate))
    lendMutation.mutate({
      data: { bookId: status.id, userId: values.userId, borrowPeriod },
    })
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
          <Skeleton
            name="book-availability"
            loading={loadingStatus}
            fallback={<p className="text-sm text-stone-400">Checking availability…</p>}
            fixture={
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="font-medium text-emerald-400">2 of 3 copies available</span>
                </p>
                <Progress
                  value={66}
                  aria-label="Copies available"
                  className="[&_[data-slot=progress-track]]:bg-amber-50/10 [&_[data-slot=progress-indicator]]:bg-red-700"
                />
              </div>
            }
          >
            {statusError && <p className="text-sm text-red-400">{statusError}</p>}
            {status && (
              <div className="space-y-2">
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
                <Progress
                  value={(status.availableCopies / status.copies) * 100}
                  aria-label="Copies available"
                  className="[&_[data-slot=progress-track]]:bg-amber-50/10 [&_[data-slot=progress-indicator]]:bg-red-700"
                />
              </div>
            )}
          </Skeleton>
          {lendMutation.isSuccess && <p className="mt-2 text-sm text-emerald-400">Lent successfully.</p>}
          {lendMutation.error ? (
            <p className="mt-2 text-sm text-red-400">
              {lendMutation.error instanceof ApiError ? lendMutation.error.message : 'Could not lend this book'}
            </p>
          ) : null}
        </div>

        {status && status.availableCopies > 0 && (
          <Show
            when={canLend}
            fallback={
              <p className="mt-4 text-xs text-stone-500">Ask a librarian to check this out for you.</p>
            }
          >
          <form onSubmit={form.handleSubmit(onLend)} className="mt-5 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Lend this book</p>

            <Field>
              <FieldLabel className="text-xs text-stone-400" htmlFor="borrower">
                Borrower
              </FieldLabel>
              <Controller
                control={form.control}
                name="userId"
                render={({ field }) => {
                  const selected = borrowers.find((b) => b.id === field.value)
                  return (
                    <Popover open={borrowerOpen} onOpenChange={setBorrowerOpen}>
                      <PopoverTrigger
                        render={
                          <Button
                            id="borrower"
                            type="button"
                            variant="outline"
                            className="h-auto w-full justify-between border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm font-normal text-stone-100 hover:bg-amber-50/10"
                          />
                        }
                      >
                        {selected ? selected.name : borrowers.length ? 'Select a user…' : 'No borrowers found'}
                        <ChevronsUpDown className="size-4 text-stone-400" />
                      </PopoverTrigger>
                      <PopoverContent
                        align="start"
                        className="w-72 border-amber-100/10 bg-[#1c130c] p-0 text-stone-100"
                      >
                        <Command className="bg-transparent">
                          <CommandInput placeholder="Search borrowers…" className="text-stone-100" />
                          <CommandList>
                            <CommandEmpty className="py-4 text-sm text-stone-500">No borrower found.</CommandEmpty>
                            <CommandGroup>
                              {borrowers.map((b) => (
                                <CommandItem
                                  key={b.id}
                                  value={b.name}
                                  onSelect={() => {
                                    field.onChange(b.id)
                                    setBorrowerOpen(false)
                                  }}
                                  className="text-stone-100 aria-selected:bg-amber-50/10"
                                >
                                  <Check
                                    className={cn('size-4', field.value === b.id ? 'opacity-100' : 'opacity-0')}
                                  />
                                  {b.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  )
                }}
              />
              <FieldError errors={[form.formState.errors.userId]} />
            </Field>

            <Field>
              <FieldLabel className="text-xs text-stone-400" htmlFor="due-date">
                Due date
              </FieldLabel>
              <Controller
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <Popover open={dueDateOpen} onOpenChange={setDueDateOpen}>
                    <PopoverTrigger
                      render={
                        <Button
                          id="due-date"
                          type="button"
                          variant="outline"
                          className="h-auto w-full justify-start gap-2 border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm font-normal text-stone-100 hover:bg-amber-50/10"
                        />
                      }
                    >
                      <CalendarIcon className="size-4 text-stone-400" />
                      {field.value.toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-auto border-amber-100/10 bg-[#1c130c] p-0">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                          if (!date) return
                          field.onChange(date)
                          setDueDateOpen(false)
                        }}
                        disabled={{ before: addDays(startOfDay(new Date()), 1) }}
                        autoFocus
                      />
                    </PopoverContent>
                  </Popover>
                )}
              />
              <FieldError errors={[form.formState.errors.dueDate]} />
            </Field>

            <Button
              type="submit"
              disabled={lendMutation.isPending || !borrowers.length}
              className="h-auto w-full bg-red-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700"
            >
              {lendMutation.isPending ? 'Lending…' : 'Lend book'}
            </Button>
          </form>
          </Show>
        )}
      </DialogContent>
    </Dialog>
  )
}
