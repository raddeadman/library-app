import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getBorrowedControllerFindMineQueryKey,
  useBorrowedControllerFindMine,
  useBorrowedControllerReturnBook,
} from '@/lib/api/generated/borrowed/borrowed'
import { ApiError } from '@/lib/custom-fetch'

function dueDate(dateBorrowed: string, borrowPeriod: number): string {
  const due = new Date(dateBorrowed)
  due.setDate(due.getDate() + borrowPeriod)
  return due.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function ReturnBookButton() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()

  const { data, isLoading: loading } = useBorrowedControllerFindMine(undefined, {
    query: { enabled: open },
  })
  const borrows = (data?.items ?? []).filter((b) => !b.returnedAt)
  const returnMutation = useBorrowedControllerReturnBook<unknown>({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getBorrowedControllerFindMineQueryKey() })
      },
    },
  })

  function handleReturn(borrowId: string) {
    returnMutation.mutate({ id: borrowId })
  }

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Return a book"
        className="fixed bottom-6 right-6 z-40 h-auto gap-2 rounded-full bg-red-800 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_10px_35px_rgba(122,32,32,0.5)] hover:bg-red-700 hover:shadow-[0_10px_40px_rgba(122,32,32,0.65)] active:scale-95"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
        </svg>
        Return a book
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md rounded-3xl border border-amber-100/10 bg-[#1c130c] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.6)] sm:max-w-md">
          <DialogTitle render={<h2 className="font-display text-lg font-bold text-amber-50" />}>
            Return a book
          </DialogTitle>

          <div className="mt-4">
            {loading && (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full bg-amber-50/5" />
                <Skeleton className="h-14 w-full bg-amber-50/5" />
              </div>
            )}
            {returnMutation.error ? (
              <p className="text-sm text-red-400">
                {returnMutation.error instanceof ApiError ? returnMutation.error.message : 'Could not return this book'}
              </p>
            ) : null}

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
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleReturn(b.id)}
                    disabled={returnMutation.isPending && returnMutation.variables?.id === b.id}
                    className="h-auto flex-shrink-0 bg-amber-50/10 px-3 py-1.5 text-xs font-medium text-stone-100 hover:bg-amber-50/20"
                  >
                    {returnMutation.isPending && returnMutation.variables?.id === b.id ? 'Returning…' : 'Return'}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
