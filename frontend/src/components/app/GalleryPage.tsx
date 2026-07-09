import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import CircularGallery from '@/components/ui/circular-gallery'
import { BookDetailModal } from '@/components/app/BookDetailModal'
import { ReturnBookButton } from '@/components/app/ReturnBookButton'
import { books, coverUrl } from '@/data/books'
import type { Book } from '@/data/books'
import type { LoginResponseDto } from '@/lib/api/generated/models'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

const MAX_DEFAULT_BOOKS = 12

interface GalleryPageProps {
  session: LoginResponseDto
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
    if (!q) return books.slice(0, MAX_DEFAULT_BOOKS)
    return books.filter((b) => b.title.toLowerCase().includes(q))
  }, [debouncedSearchQuery])

  const galleryItems = useMemo(
    () => filteredBooks.map((b) => ({ image: coverUrl(b.isbn), text: b.title, id: b.isbn })),
    [filteredBooks],
  )

  // Fewer results -> tighter curve (smaller circle); more results -> flatter arc.
  // Calibrated so MAX_DEFAULT_BOOKS lands close to the original fixed bend of 3.
  const galleryBend = useMemo(() => {
    const count = Math.max(galleryItems.length, 1)
    return Math.min(6, Math.max(1.5, 9 / Math.sqrt(count)))
  }, [galleryItems.length])

  const hasResults = filteredBooks.length > 0

  function handleItemClick(item: { id?: string }) {
    const book = books.find((b) => b.isbn === item.id)
    if (book) setSelectedBook(book)
  }

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[#241a10]">
      <div
        aria-hidden
        className="tablet-texture pointer-events-none absolute inset-0"
      />

      <div className="relative z-40 flex flex-shrink-0 items-center justify-end gap-3 px-6 pt-3 text-xs text-stone-300">
        {isStaff && (
          <Link
            to="/borrow-list"
            className={buttonVariants({
              variant: 'outline',
              className:
                'h-auto rounded-full border-amber-100/10 bg-amber-50/5 px-3 py-1.5 font-medium text-stone-200 hover:bg-amber-50/10 hover:text-white',
            })}
          >
            Circulation desk
          </Link>
        )}
        {isAdmin && (
          <Link
            to="/admin"
            className={buttonVariants({
              variant: 'outline',
              className:
                'h-auto rounded-full border-amber-100/10 bg-amber-50/5 px-3 py-1.5 font-medium text-stone-200 hover:bg-amber-50/10 hover:text-white',
            })}
          >
            Administration
          </Link>
        )}
        <span>
          Signed in as <span className="text-white">{session.user.name}</span>{' '}
          <span className="text-stone-400">({session.user.roles.join(', ')})</span>
        </span>
        <Button
          type="button"
          variant="outline"
          onClick={onLogout}
          className="h-auto rounded-full border-amber-100/10 bg-amber-50/5 px-3 py-1.5 font-medium text-stone-300 hover:bg-amber-50/10 hover:text-white"
        >
          Log out
        </Button>
      </div>

      <header className="relative z-10 flex-shrink-0 px-6 pt-2 pb-2 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-amber-300/70">
          Ex Libris
        </p>
        <h1 className="font-display mt-1 bg-gradient-to-b from-amber-100 to-amber-200/70 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-5xl">
          Public Library
        </h1>
      </header>

      <main className="relative z-10 flex min-h-0 flex-1 flex-col px-4 sm:px-6">
        <div className="relative min-h-0 flex-1 w-full">
          {hasResults ? (
            <CircularGallery
              key={galleryItems.map((i) => i.text).join('|')}
              items={galleryItems}
              bend={galleryBend}
              borderRadius={0.06}
              textColor="#ffffff"
              font="600 28px Playfair Display, serif"
              scrollSpeed={2}
              scrollEase={0.05}
              onItemClick={handleItemClick}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <span className="text-2xl">🔍</span>
              <p className="text-lg font-medium text-white">No books found</p>
              <p className="text-sm text-stone-300">
                Nothing matches &ldquo;{searchQuery}&rdquo; — try another title.
              </p>
            </div>
          )}
        </div>

        <div className="mx-auto mt-2 flex w-full max-w-md flex-shrink-0 flex-col items-center gap-2">
          <div className="group relative w-full">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-500 transition-colors group-focus-within:text-amber-300"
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
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books by title…"
              aria-label="Search books by title"
              autoComplete="off"
              spellCheck={false}
              className="h-auto w-full rounded-2xl border-amber-100/10 bg-amber-50/5 py-3.5 pl-12 pr-11 text-base text-stone-100 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md focus-visible:border-amber-600/60 focus-visible:bg-amber-50/[0.07] focus-visible:ring-amber-500/20"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full text-stone-400 hover:bg-amber-50/10 hover:text-stone-100"
              >
                ✕
              </Button>
            )}
          </div>
          <p className="h-5 text-xs text-stone-400">
            {hasResults
              ? `Showing ${filteredBooks.length} of ${books.length} books`
              : ''}
          </p>
        </div>
      </main>

      <footer className="relative z-10 flex-shrink-0 px-6 py-2 text-center text-xs text-stone-500">
        Book covers courtesy of{' '}
        <a
          href="https://openlibrary.org"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-stone-400 underline decoration-stone-600 underline-offset-4 transition hover:text-amber-300 hover:decoration-amber-500"
        >
          Open Library
        </a>
        .
      </footer>

      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          session={{ roles: session.user.roles }}
        />
      )}
      <ReturnBookButton />
    </div>
  )
}
