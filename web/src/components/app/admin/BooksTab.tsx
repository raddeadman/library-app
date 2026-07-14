import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Skeleton } from 'boneyard-js/react'
import { Button } from '@/components/ui/button'
import { Field, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  getBooksControllerFindAllQueryKey,
  useBooksControllerCreate,
  useBooksControllerFindAll,
  useBooksControllerUpdate,
} from '@/lib/api/generated/books/books'
import type { BookDto } from '@/lib/api/generated/models'
import { ApiError } from '@/lib/custom-fetch'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

const bookSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  author: z.string().min(1, 'Author is required'),
  isbn: z.string().optional(),
  copies: z.number().int().min(1, 'Must be at least 1'),
})

type BookFormValues = z.infer<typeof bookSchema>

const EMPTY_BOOK_FORM: BookFormValues = { title: '', author: '', isbn: '', copies: 1 }

// Rendered only while boneyard's capture browser snapshots this table
// (the real books query can't resolve during that pass).
const FIXTURE_BOOKS: BookDto[] = [
  { id: 'fixture-1', title: 'Sample Title One', author: 'Sample Author', isbn: '9780000000001', copies: 3, createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'fixture-2', title: 'Sample Title Two', author: 'Sample Author', isbn: '9780000000002', copies: 1, createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'fixture-3', title: 'Sample Title Three', author: 'Sample Author', isbn: null, copies: 5, createdAt: '2026-01-01T00:00:00.000Z' },
]

function BooksFixtureTable() {
  return (
    <div className="max-h-[28rem] overflow-y-auto rounded-2xl border border-amber-100/10">
      <Table>
        <TableHeader>
          <TableRow className="border-amber-100/10 hover:bg-transparent">
            <TableHead className="text-stone-400">Title</TableHead>
            <TableHead className="text-stone-400">Author</TableHead>
            <TableHead className="text-stone-400">ISBN</TableHead>
            <TableHead className="text-stone-400">Copies</TableHead>
            <TableHead className="text-right text-stone-400">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {FIXTURE_BOOKS.map((book) => (
            <TableRow key={book.id} className="border-amber-100/10 hover:bg-amber-50/5">
              <TableCell className="font-medium text-stone-100">{book.title}</TableCell>
              <TableCell className="text-stone-400">{book.author}</TableCell>
              <TableCell className="text-stone-400">{book.isbn ?? '—'}</TableCell>
              <TableCell className="text-stone-400">{book.copies}</TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-auto bg-amber-50/10 px-3 py-1.5 text-xs font-medium text-stone-100 hover:bg-amber-50/20"
                >
                  Edit
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function BooksTab() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 1000)

  const {
    data,
    isLoading: loading,
    error: queryError,
  } = useBooksControllerFindAll({ search: debouncedSearch || undefined })
  const books = data?.items ?? []
  const error = queryError instanceof ApiError ? queryError.message : queryError ? 'Failed to load books' : null

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)

  const editForm = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: EMPTY_BOOK_FORM,
  })
  const addForm = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: EMPTY_BOOK_FORM,
  })

  function invalidateBooks() {
    queryClient.invalidateQueries({ queryKey: getBooksControllerFindAllQueryKey() })
  }

  const createMutation = useBooksControllerCreate<unknown>({
    mutation: {
      onSuccess: () => {
        addForm.reset(EMPTY_BOOK_FORM)
        setShowAddForm(false)
        invalidateBooks()
      },
    },
  })
  const updateMutation = useBooksControllerUpdate<unknown>({
    mutation: {
      onSuccess: () => {
        setEditingId(null)
        invalidateBooks()
      },
    },
  })

  function startEdit(book: BookDto) {
    setEditingId(book.id)
    editForm.reset({
      title: book.title,
      author: book.author,
      isbn: book.isbn ?? '',
      copies: book.copies,
    })
  }

  function onSave(bookId: string, values: BookFormValues) {
    updateMutation.mutate({
      id: bookId,
      data: { title: values.title, author: values.author, isbn: values.isbn || undefined, copies: values.copies },
    })
  }

  function onAdd(values: BookFormValues) {
    createMutation.mutate({
      data: { title: values.title, author: values.author, isbn: values.isbn || undefined, copies: values.copies },
    })
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <Input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search books by title or author…"
          className="h-auto flex-1 rounded-xl border-amber-100/10 bg-amber-50/5 px-4 py-2.5 text-sm text-stone-100 focus-visible:border-amber-600/60"
        />
        <Button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="h-auto flex-shrink-0 rounded-xl bg-red-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700"
        >
          {showAddForm ? 'Cancel' : 'Add book'}
        </Button>
      </div>

      {showAddForm && (
        <form
          onSubmit={addForm.handleSubmit(onAdd)}
          className="mt-4 space-y-3 rounded-2xl border border-amber-100/10 bg-amber-50/5 p-4"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">New book</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <Input
                placeholder="Title"
                {...addForm.register('title')}
                className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
              />
              <FieldError errors={[addForm.formState.errors.title]} />
            </Field>
            <Field>
              <Input
                placeholder="Author"
                {...addForm.register('author')}
                className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
              />
              <FieldError errors={[addForm.formState.errors.author]} />
            </Field>
            <Input
              placeholder="ISBN (optional)"
              {...addForm.register('isbn')}
              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
            />
            <Field>
              <Input
                type="number"
                min={1}
                placeholder="Copies"
                {...addForm.register('copies', { valueAsNumber: true })}
                className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
              />
              <FieldError errors={[addForm.formState.errors.copies]} />
            </Field>
          </div>
          {createMutation.error ? (
            <p className="text-sm text-red-400">
              {createMutation.error instanceof ApiError ? createMutation.error.message : 'Could not add book'}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={createMutation.isPending}
            className="h-auto bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            {createMutation.isPending ? 'Adding…' : 'Add book'}
          </Button>
        </form>
      )}

      <div className="mt-6">
        <Skeleton
          name="admin-books-table"
          loading={loading}
          fallback={
            <div className="space-y-3">
              <div className="h-14 w-full rounded-xl bg-amber-50/5" />
              <div className="h-14 w-full rounded-xl bg-amber-50/5" />
              <div className="h-14 w-full rounded-xl bg-amber-50/5" />
            </div>
          }
          fixture={<BooksFixtureTable />}
        >
          {error && <p className="text-sm text-red-400">{error}</p>}
          {!error && books.length === 0 && (
            <p className="text-sm text-stone-500">No books match your search.</p>
          )}

          {!error && books.length > 0 && (
            <div className="max-h-[28rem] overflow-y-auto rounded-2xl border border-amber-100/10">
              <Table>
              <TableHeader>
                <TableRow className="border-amber-100/10 hover:bg-transparent">
                  <TableHead className="text-stone-400">Title</TableHead>
                  <TableHead className="text-stone-400">Author</TableHead>
                  <TableHead className="text-stone-400">ISBN</TableHead>
                  <TableHead className="text-stone-400">Copies</TableHead>
                  <TableHead className="text-right text-stone-400">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {books.map((book) =>
                  editingId === book.id ? (
                    <TableRow key={book.id} className="border-amber-100/10 bg-amber-50/5 hover:bg-amber-50/5">
                      <TableCell colSpan={5}>
                        <div className="space-y-3 py-2">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Field>
                              <Input
                                {...editForm.register('title')}
                                className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                              />
                              <FieldError errors={[editForm.formState.errors.title]} />
                            </Field>
                            <Field>
                              <Input
                                {...editForm.register('author')}
                                className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                              />
                              <FieldError errors={[editForm.formState.errors.author]} />
                            </Field>
                            <Input
                              {...editForm.register('isbn')}
                              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                            />
                            <Field>
                              <Input
                                type="number"
                                min={1}
                                {...editForm.register('copies', { valueAsNumber: true })}
                                className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                              />
                              <FieldError errors={[editForm.formState.errors.copies]} />
                            </Field>
                          </div>
                          {updateMutation.error ? (
                            <p className="text-sm text-red-400">
                              {updateMutation.error instanceof ApiError ? updateMutation.error.message : 'Could not save book'}
                            </p>
                          ) : null}
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              disabled={updateMutation.isPending}
                              onClick={editForm.handleSubmit((values) => onSave(book.id, values))}
                              className="h-auto bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                            >
                              {updateMutation.isPending ? 'Saving…' : 'Save'}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => setEditingId(null)}
                              className="h-auto bg-amber-50/10 px-4 py-2 text-sm font-medium text-stone-200 hover:bg-amber-50/20"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    <TableRow key={book.id} className="border-amber-100/10 hover:bg-amber-50/5">
                      <TableCell className="font-medium text-stone-100">{book.title}</TableCell>
                      <TableCell className="text-stone-400">{book.author}</TableCell>
                      <TableCell className="text-stone-400">{book.isbn ?? '—'}</TableCell>
                      <TableCell className="text-stone-400">{book.copies}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => startEdit(book)}
                          className="h-auto bg-amber-50/10 px-3 py-1.5 text-xs font-medium text-stone-100 hover:bg-amber-50/20"
                        >
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
              </Table>
            </div>
          )}
        </Skeleton>
      </div>
    </div>
  )
}
