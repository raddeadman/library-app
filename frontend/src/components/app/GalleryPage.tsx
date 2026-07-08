import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import CircularGallery from '@/components/ui/circular-gallery'
import { BookDetailModal } from '@/components/app/BookDetailModal'
import { ReturnBookButton } from '@/components/app/ReturnBookButton'
import { books, coverUrl } from '@/data/books'
import type { Book } from '@/data/books'
import type { LoginResult } from '@/lib/api'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

interface GalleryPageProps {
  session: LoginResult
  onLogout: () => void
}

export function GalleryPage({ session, onLogout }: GalleryPageProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 1000)
  const [selectedBook, setSelectedBook] = useState<Book | null>(null)

  const isAdmin = session.user.roles.includes('ADMIN')
  const isStaff = isAdmin || session.user.roles.includes('LIBRARIAN')

  const filteredBooks = useMemo(() => {
    const q = debouncedSearchQuery.trim().toLowerCase()
    if (!q) return books
    return books.filter((b) => b.title.toLowerCase().includes(q))
  }, [debouncedSearchQuery])

  const galleryItems = useMemo(
    () => filteredBooks.map((b) => ({ image: coverUrl(b.isbn), text: b.title, id: b.isbn })),
    [filteredBooks],
  )

  const hasResults = filteredBooks.length > 0

  function handleItemClick(item: { id?: string }) {
    const book = books.find((b) => b.isbn === item.id)
    if (book) setSelectedBook(book)
  }

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-[#05060a]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_-10%,rgba(129,90,255,0.22),transparent_60%),radial-gradient(60%_50%_at_100%_110%,rgba(56,189,248,0.14),transparent_60%)]"
      />

      <div className="relative z-40 flex items-center justify-end gap-3 px-6 pt-6 text-xs text-slate-400">
        {isStaff && (
          <Link
            to="/borrow-list"
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Borrow list
          </Link>
        )}
        {isAdmin && (
          <Link
            to="/admin"
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Admin
          </Link>
        )}
        <span>
          Signed in as <span className="text-slate-200">{session.user.name}</span>{' '}
          <span className="text-slate-500">({session.user.roles.join(', ')})</span>
        </span>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          Log out
        </button>
      </div>

      <header className="relative z-10 px-6 pt-6 pb-6 text-center sm:pt-10">
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-indigo-300/70">
          A shelf that spins
        </p>
        <h1 className="mt-4 bg-gradient-to-b from-white to-white/60 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-6xl">
          The Book Carousel
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Drag, scroll, or use the arrow keys to spin through {books.length} classics.
          Cover art is pulled live from the Open Library.
        </p>
      </header>

      <main className="relative z-10 flex flex-1 flex-col px-4 sm:px-6">
        <div className="relative h-[52vh] min-h-[360px] w-full sm:h-[58vh]">
          {hasResults ? (
            <CircularGallery
              key={galleryItems.map((i) => i.text).join('|')}
              items={galleryItems}
              bend={3}
              borderRadius={0.06}
              textColor="#f5f3ff"
              font="600 28px Inter, sans-serif"
              scrollSpeed={2}
              scrollEase={0.05}
              onItemClick={handleItemClick}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <span className="text-2xl">🔍</span>
              <p className="text-lg font-medium text-slate-200">No books found</p>
              <p className="text-sm text-slate-500">
                Nothing matches &ldquo;{searchQuery}&rdquo; — try another title.
              </p>
            </div>
          )}
        </div>

        <div className="mx-auto mt-4 flex w-full max-w-md flex-col items-center gap-3 sm:mt-8">
          <div className="group relative w-full">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-indigo-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books by title…"
              aria-label="Search books by title"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-2xl border border-white/10 bg-white/5 py-3.5 pl-12 pr-11 text-base text-slate-100 placeholder:text-slate-500 shadow-[0_8px_30px_rgba(0,0,0,0.35)] outline-none backdrop-blur-md transition focus:border-indigo-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-indigo-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
              >
                ✕
              </button>
            )}
          </div>
          <p className="h-5 text-xs text-slate-500">
            {hasResults
              ? `Showing ${filteredBooks.length} of ${books.length} books`
              : ''}
          </p>
        </div>
      </main>

      <footer className="relative z-10 mt-auto px-6 py-8 text-center text-xs text-slate-500">
        Book covers courtesy of{' '}
        <a
          href="https://openlibrary.org"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-slate-400 underline decoration-slate-600 underline-offset-4 transition hover:text-indigo-300 hover:decoration-indigo-400"
        >
          Open Library
        </a>
        .
      </footer>

      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          session={{ token: session.accessToken, roles: session.user.roles }}
        />
      )}
      <ReturnBookButton token={session.accessToken} />
    </div>
  )
}
