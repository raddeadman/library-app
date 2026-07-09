import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { createBook, getBooks, updateBook } from '@/lib/api'
import type { Book } from '@/lib/api'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

interface BookFormState {
  title: string
  author: string
  isbn: string
  copies: string
}

const EMPTY_BOOK_FORM: BookFormState = { title: '', author: '', isbn: '', copies: '1' }

export function BooksTab() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 1000)

  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<BookFormState>(EMPTY_BOOK_FORM)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [showAddForm, setShowAddForm] = useState(false)
  const [addForm, setAddForm] = useState<BookFormState>(EMPTY_BOOK_FORM)
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  function loadBooks() {
    setLoading(true)
    setError(null)
    getBooks(debouncedSearch)
      .then(setBooks)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load books'))
      .finally(() => setLoading(false))
  }

  useEffect(loadBooks, [debouncedSearch])

  function startEdit(book: Book) {
    setEditingId(book.id)
    setSaveError(null)
    setEditForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn ?? '',
      copies: String(book.copies),
    })
  }

  async function handleSave(bookId: string) {
    setSaving(true)
    setSaveError(null)
    try {
      await updateBook(bookId, {
        title: editForm.title,
        author: editForm.author,
        isbn: editForm.isbn || undefined,
        copies: Number(editForm.copies),
      })
      setEditingId(null)
      loadBooks()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save book')
    } finally {
      setSaving(false)
    }
  }

  async function handleAdd() {
    setAdding(true)
    setAddError(null)
    try {
      await createBook({
        title: addForm.title,
        author: addForm.author,
        isbn: addForm.isbn || undefined,
        copies: Number(addForm.copies) || 1,
      })
      setAddForm(EMPTY_BOOK_FORM)
      setShowAddForm(false)
      loadBooks()
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Could not add book')
    } finally {
      setAdding(false)
    }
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
        <div className="mt-4 space-y-3 rounded-2xl border border-amber-100/10 bg-amber-50/5 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">New book</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              required
              placeholder="Title"
              value={addForm.title}
              onChange={(e) => setAddForm((f) => ({ ...f, title: e.target.value }))}
              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
            />
            <Input
              required
              placeholder="Author"
              value={addForm.author}
              onChange={(e) => setAddForm((f) => ({ ...f, author: e.target.value }))}
              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
            />
            <Input
              placeholder="ISBN (optional)"
              value={addForm.isbn}
              onChange={(e) => setAddForm((f) => ({ ...f, isbn: e.target.value }))}
              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
            />
            <Input
              type="number"
              min={1}
              placeholder="Copies"
              value={addForm.copies}
              onChange={(e) => setAddForm((f) => ({ ...f, copies: e.target.value }))}
              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
            />
          </div>
          {addError && <p className="text-sm text-red-400">{addError}</p>}
          <Button
            type="button"
            disabled={adding || !addForm.title || !addForm.author}
            onClick={handleAdd}
            className="h-auto bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            {adding ? 'Adding…' : 'Add book'}
          </Button>
        </div>
      )}

      <div className="mt-6">
        {loading && (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full bg-amber-50/5" />
            <Skeleton className="h-14 w-full bg-amber-50/5" />
            <Skeleton className="h-14 w-full bg-amber-50/5" />
          </div>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}
        {!loading && !error && books.length === 0 && (
          <p className="text-sm text-stone-500">No books match your search.</p>
        )}

        {!loading && !error && books.length > 0 && (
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
                            <Input
                              required
                              value={editForm.title}
                              onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                            />
                            <Input
                              required
                              value={editForm.author}
                              onChange={(e) => setEditForm((f) => ({ ...f, author: e.target.value }))}
                              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                            />
                            <Input
                              value={editForm.isbn}
                              onChange={(e) => setEditForm((f) => ({ ...f, isbn: e.target.value }))}
                              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                            />
                            <Input
                              type="number"
                              min={1}
                              value={editForm.copies}
                              onChange={(e) => setEditForm((f) => ({ ...f, copies: e.target.value }))}
                              className="h-auto border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                            />
                          </div>
                          {saveError && <p className="text-sm text-red-400">{saveError}</p>}
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              disabled={saving || !editForm.title || !editForm.author}
                              onClick={() => handleSave(book.id)}
                              className="h-auto bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                            >
                              {saving ? 'Saving…' : 'Save'}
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
      </div>
    </div>
  )
}
