import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  changeUserRole,
  createBook,
  getAllUsers,
  getBooks,
  updateBook,
  updateUser,
} from '@/lib/api'
import type { AdminUser, Book } from '@/lib/api'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

const ROLES = ['ADMIN', 'LIBRARIAN', 'USER']

interface AdminPageProps {
  token: string
}

export function AdminPage({ token }: AdminPageProps) {
  const [tab, setTab] = useState<'users' | 'books'>('users')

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

        <h1 className="mt-6 bg-gradient-to-b from-white to-white/60 bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">
          Admin
        </h1>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              tab === 'users' ? 'bg-indigo-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            Users
          </button>
          <button
            type="button"
            onClick={() => setTab('books')}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              tab === 'books' ? 'bg-indigo-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            Books
          </button>
        </div>

        <div className="mt-8">{tab === 'users' ? <UsersTab token={token} /> : <BooksTab token={token} />}</div>
      </div>
    </div>
  )
}

function UsersTab({ token }: { token: string }) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'USER' })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  function loadUsers() {
    setLoading(true)
    setError(null)
    getAllUsers(token)
      .then(setUsers)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load users'))
      .finally(() => setLoading(false))
  }

  useEffect(loadUsers, [token])

  function startEdit(user: AdminUser) {
    setEditingId(user.id)
    setSaveError(null)
    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      role: user.roles[0]?.role.name ?? 'USER',
    })
  }

  async function handleSave(e: FormEvent, user: AdminUser) {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      await updateUser(token, user.id, { name: form.name, email: form.email, phone: form.phone })
      const currentRole = user.roles[0]?.role.name
      if (form.role !== currentRole) {
        await changeUserRole(token, user.id, form.role)
      }
      setEditingId(null)
      loadUsers()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save user')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      {loading && <p className="text-sm text-slate-400">Loading…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}

      <ul className="space-y-3">
        {users.map((user) => (
          <li key={user.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
            {editingId === user.id ? (
              <form onSubmit={(e) => handleSave(e, user)} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Name</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Email</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Phone</label>
                    <input
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Role</label>
                    <select
                      value={form.role}
                      onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {saveError && <p className="text-sm text-rose-400">{saveError}</p>}

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/20"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                  {user.phone && <p className="text-xs text-slate-500">{user.phone}</p>}
                  <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-300">
                    {user.roles.map((r) => r.role.name).join(', ') || 'No role'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => startEdit(user)}
                  className="flex-shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-white/20"
                >
                  Edit
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

interface BookFormState {
  title: string
  author: string
  isbn: string
  copies: string
}

const EMPTY_BOOK_FORM: BookFormState = { title: '', author: '', isbn: '', copies: '1' }

function BooksTab({ token }: { token: string }) {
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

  useEffect(loadBooks, [debouncedSearch, token])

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

  async function handleSave(e: FormEvent, bookId: string) {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      await updateBook(token, bookId, {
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

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    setAdding(true)
    setAddError(null)
    try {
      await createBook(token, {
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
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search books by title or author…"
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-400/60"
        />
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="flex-shrink-0 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-400"
        >
          {showAddForm ? 'Cancel' : 'Add book'}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAdd} className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">New book</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Title"
              value={addForm.title}
              onChange={(e) => setAddForm((f) => ({ ...f, title: e.target.value }))}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
            />
            <input
              required
              placeholder="Author"
              value={addForm.author}
              onChange={(e) => setAddForm((f) => ({ ...f, author: e.target.value }))}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
            />
            <input
              placeholder="ISBN (optional)"
              value={addForm.isbn}
              onChange={(e) => setAddForm((f) => ({ ...f, isbn: e.target.value }))}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
            />
            <input
              type="number"
              min={1}
              placeholder="Copies"
              value={addForm.copies}
              onChange={(e) => setAddForm((f) => ({ ...f, copies: e.target.value }))}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
            />
          </div>
          {addError && <p className="text-sm text-rose-400">{addError}</p>}
          <button
            type="submit"
            disabled={adding}
            className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {adding ? 'Adding…' : 'Add book'}
          </button>
        </form>
      )}

      <div className="mt-6">
        {loading && <p className="text-sm text-slate-400">Loading…</p>}
        {error && <p className="text-sm text-rose-400">{error}</p>}
        {!loading && !error && books.length === 0 && (
          <p className="text-sm text-slate-500">No books match your search.</p>
        )}

        <ul className="max-h-[28rem] space-y-3 overflow-y-auto">
          {books.map((book) => (
            <li key={book.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              {editingId === book.id ? (
                <form onSubmit={(e) => handleSave(e, book.id)} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={editForm.title}
                      onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    />
                    <input
                      required
                      value={editForm.author}
                      onChange={(e) => setEditForm((f) => ({ ...f, author: e.target.value }))}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    />
                    <input
                      value={editForm.isbn}
                      onChange={(e) => setEditForm((f) => ({ ...f, isbn: e.target.value }))}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    />
                    <input
                      type="number"
                      min={1}
                      value={editForm.copies}
                      onChange={(e) => setEditForm((f) => ({ ...f, copies: e.target.value }))}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                    />
                  </div>
                  {saveError && <p className="text-sm text-rose-400">{saveError}</p>}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/20"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">{book.title}</p>
                    <p className="text-xs text-slate-500">
                      {book.author} · {book.copies} {book.copies === 1 ? 'copy' : 'copies'}
                      {book.isbn ? ` · ${book.isbn}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEdit(book)}
                    className="flex-shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-white/20"
                  >
                    Edit
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
