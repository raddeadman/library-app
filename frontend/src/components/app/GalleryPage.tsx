import { useMemo, useState } from 'react'
import { BookOpen, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BookDetailModal } from '@/components/app/BookDetailModal'
import type { CatalogBook } from '@/components/app/BookDetailModal'
import { ReturnBookButton } from '@/components/app/ReturnBookButton'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import CircularGallery from '@/components/ui/circular-gallery'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { coverUrl } from '@/data/books'
import { useBooksControllerFindAll } from '@/lib/api/generated/books/books'
import type { BookDto, LoginResponseDto } from '@/lib/api/generated/models'
import { ApiError } from '@/lib/custom-fetch'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

const MAX_DEFAULT_BOOKS = 12
const MAX_SUGGESTIONS = 8

interface GalleryPageProps {
  session: LoginResponseDto
  onLogout: () => void
}

export function GalleryPage({ session, onLogout }: GalleryPageProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 1000)
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [selectedBook, setSelectedBook] = useState<CatalogBook | null>(null)
  const [showCircularView, setShowCircularView] = useState(false)

  const isAdmin = session.user.roles.includes('ADMIN')
  const isStaff = isAdmin || session.user.roles.includes('LIBRARIAN')

  const {
    data: allBooks = [],
    isLoading: loadingCatalog,
    error: catalogQueryError,
  } = useBooksControllerFindAll<BookDto[], unknown>()
  const catalogError =
    catalogQueryError instanceof ApiError ? catalogQueryError.message : catalogQueryError ? 'Failed to load the catalog' : null

  // Only books with an ISBN have a fetchable cover and a lend/detail flow keyed by isbn.
  const catalogBooks = useMemo(() => allBooks.filter((b): b is CatalogBook => !!b.isbn), [allBooks])

  const filteredBooks = useMemo(() => {
    const q = debouncedSearchQuery.trim().toLowerCase()
    if (!q) return catalogBooks.slice(0, MAX_DEFAULT_BOOKS)
    return catalogBooks.filter((b) => b.title.toLowerCase().includes(q))
  }, [catalogBooks, debouncedSearchQuery])

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return catalogBooks.filter((b) => b.title.toLowerCase().includes(q)).slice(0, MAX_SUGGESTIONS)
  }, [catalogBooks, searchQuery])

  const hasResults = filteredBooks.length > 0

  function openBook(book: CatalogBook) {
    setSelectedBook(book)
    setSuggestionsOpen(false)
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#241a10]">
      <div aria-hidden className="tablet-texture pointer-events-none fixed inset-0" />

      <div className="relative z-40 flex flex-shrink-0 flex-wrap items-center justify-end gap-3 px-6 pt-3 text-xs text-stone-300">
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
        {isStaff && (
          <Link
            to="/calendar"
            className={buttonVariants({
              variant: 'outline',
              className:
                'h-auto rounded-full border-amber-100/10 bg-amber-50/5 px-3 py-1.5 font-medium text-stone-200 hover:bg-amber-50/10 hover:text-white',
            })}
          >
            Due calendar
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
        {isAdmin && (
          <Link
            to="/components"
            className={buttonVariants({
              variant: 'outline',
              className:
                'h-auto rounded-full border-amber-100/10 bg-amber-50/5 px-3 py-1.5 font-medium text-stone-200 hover:bg-amber-50/10 hover:text-white',
            })}
          >
            Components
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
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-amber-300/70">Ex Libris</p>
        <h1 className="font-display mt-1 bg-gradient-to-b from-amber-100 to-amber-200/70 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-5xl">
          Public Library
        </h1>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 pb-16 sm:px-6">
        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2">
          <Popover open={suggestionsOpen && suggestions.length > 0} onOpenChange={setSuggestionsOpen}>
            <PopoverTrigger
              render={
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setSuggestionsOpen(true)
                  }}
                  onFocus={() => setSuggestionsOpen(true)}
                  type="text"
                  placeholder="Search books by title…"
                  aria-label="Search books by title"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-auto w-full rounded-2xl border-amber-100/10 bg-amber-50/5 px-4 py-3.5 text-base text-stone-100 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md focus-visible:border-amber-600/60 focus-visible:bg-amber-50/[0.07] focus-visible:ring-amber-500/20"
                />
              }
            />
            <PopoverContent
              align="start"
              className="w-96 max-w-[90vw] border-amber-100/10 bg-[#1c130c] p-0 text-stone-100"
            >
              <Command className="bg-transparent">
                <CommandList>
                  <CommandEmpty className="py-4 text-sm text-stone-500">No matching books.</CommandEmpty>
                  <CommandGroup>
                    {suggestions.map((b) => (
                      <CommandItem
                        key={b.id}
                        value={b.title}
                        onSelect={() => openBook(b)}
                        className="gap-2 text-stone-100 aria-selected:bg-amber-50/10"
                      >
                        <BookOpen className="size-4 text-stone-400" />
                        <span className="truncate">{b.title}</span>
                        <span className="ml-auto truncate text-xs text-stone-500">{b.author}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <p className="h-5 text-xs text-stone-400">
            {hasResults ? `Showing ${filteredBooks.length} of ${catalogBooks.length} books` : ''}
          </p>
        </div>

        <div className="mt-6">
          {loadingCatalog ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <p className="text-sm text-stone-300">Loading the catalog…</p>
            </div>
          ) : catalogError ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <p className="text-sm text-red-400">{catalogError}</p>
            </div>
          ) : hasResults ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {filteredBooks.map((book) => (
                <Card
                  key={book.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openBook(book)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') openBook(book)
                  }}
                  className="cursor-pointer border-amber-100/10 bg-amber-50/5 py-0 transition hover:bg-amber-50/10 hover:ring-amber-500/30"
                >
                  <img
                    src={coverUrl(book.isbn)}
                    alt={`Cover of ${book.title}`}
                    className="aspect-[2/3] w-full object-cover"
                  />
                  <CardContent className="px-3 py-3">
                    <p className="truncate text-sm font-medium text-stone-100">{book.title}</p>
                    <p className="truncate text-xs text-stone-400">{book.author}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <span className="text-2xl">🔍</span>
              <p className="text-lg font-medium text-white">No books found</p>
              <p className="text-sm text-stone-300">
                Nothing matches &ldquo;{searchQuery}&rdquo; — try another title.
              </p>
            </div>
          )}
        </div>

        {hasResults && (
          <div className="mt-8 flex flex-col items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowCircularView((v) => !v)}
              className="h-auto gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-stone-400 hover:bg-amber-50/5 hover:text-amber-200"
            >
              <Sparkles className="size-3.5" />
              {showCircularView ? 'Hide the circular shelf' : 'Wander the circular shelf'}
            </Button>
            {showCircularView && (
              <div className="relative h-72 w-full">
                <CircularGallery
                  key={filteredBooks.map((b) => b.title).join('|')}
                  items={filteredBooks.map((b) => ({ image: coverUrl(b.isbn), text: b.title, id: b.id }))}
                  bend={Math.min(6, Math.max(1.5, 9 / Math.sqrt(Math.max(filteredBooks.length, 1))))}
                  borderRadius={0.06}
                  textColor="#ffffff"
                  font="600 24px Playfair Display, serif"
                  scrollSpeed={2}
                  scrollEase={0.05}
                  onItemClick={(item) => {
                    const book = filteredBooks.find((b) => b.id === item.id)
                    if (book) openBook(book)
                  }}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 flex-shrink-0 px-6 py-4 text-center text-xs text-stone-500">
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
