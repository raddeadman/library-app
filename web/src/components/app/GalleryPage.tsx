import { useMemo, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Skeleton } from 'boneyard-js/react'
import { BookDetailModal } from '@/components/app/BookDetailModal'
import type { CatalogBook } from '@/components/app/BookDetailModal'
import { PageShell } from '@/components/app/PageShell'
import { ReturnBookButton } from '@/components/app/ReturnBookButton'
import { Button, buttonVariants } from '@/components/ui/button'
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
import { getErrorMessage } from '@/lib/custom-fetch'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { Match, Switch } from '@/lib/control-flow'
import { RoleGate } from '@/lib/role-gate'
import { useSession } from '@/lib/session'
import { ADMIN_ROLES, STAFF_ROLES } from '@/lib/roles'
import type { RoleName } from '@/lib/roles'

const MAX_DEFAULT_BOOKS = 12
const MAX_SUGGESTIONS = 8

// Rendered only while boneyard's capture browser snapshots this component
// (the real catalog query can't resolve during that pass).
const FIXTURE_GALLERY_ITEMS = [
  { image: coverUrl('9780000000001'), text: 'Sample Title', id: 'fixture-1' },
  { image: coverUrl('9780000000002'), text: 'Another Sample', id: 'fixture-2' },
  { image: coverUrl('9780000000003'), text: 'Third Sample', id: 'fixture-3' },
]

interface GalleryPageProps {
  onLogout: () => void
}

const NAV_LINK_CLASS = buttonVariants({
  variant: 'outline',
  className:
    'h-auto rounded-full border-amber-100/10 bg-amber-50/5 px-3 py-1.5 font-medium text-stone-200 hover:bg-amber-50/10 hover:text-white',
})

const NAV_LINKS: { to: string; label: string; roles: RoleName[] }[] = [
  { to: '/borrow-list', label: 'Circulation desk', roles: STAFF_ROLES },
  { to: '/calendar', label: 'Due calendar', roles: STAFF_ROLES },
  { to: '/admin', label: 'Administration', roles: ADMIN_ROLES },
  { to: '/components', label: 'Components', roles: ADMIN_ROLES },
]

export function GalleryPage({ onLogout }: GalleryPageProps) {
  const { session } = useSession()
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 1000)
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [selectedBook, setSelectedBook] = useState<CatalogBook | null>(null)

  const {
    data,
    isLoading: loadingCatalog,
    error: catalogQueryError,
  } = useBooksControllerFindAll()
  const allBooks = data?.items ?? []
  const catalogError = getErrorMessage(catalogQueryError, 'Failed to load the catalog')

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
    <PageShell className="flex h-svh flex-col overflow-hidden" overlayFixed>
      <div className="relative z-40 flex flex-shrink-0 flex-wrap items-center justify-end gap-3 px-6 pt-3 text-xs text-stone-300">
        {NAV_LINKS.map((link) => (
          <RoleGate key={link.to} roles={link.roles}>
            <Link to={link.to} className={NAV_LINK_CLASS}>
              {link.label}
            </Link>
          </RoleGate>
        ))}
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

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-2 pb-2 sm:px-4">
        <div className="mx-auto flex w-full max-w-md flex-shrink-0 flex-col items-center gap-2 px-2 sm:px-0">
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
              className="w-96 max-w-[90vw] border-amber-100/10 p-0 text-stone-100"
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

        {/* ~50vh gallery leaves Ex Libris + search above the fold; absolute
            children fill this box (boneyard's content wrapper has no height). */}
        <div className="relative mt-2 min-h-0 w-full flex-1">
          <Skeleton
            name="catalog-gallery"
            loading={loadingCatalog}
            className="absolute inset-0 block h-full min-h-[16rem] w-full"
            fallback={<div className="h-full w-full rounded-2xl bg-[#241a10]" />}
            fixture={
              <CircularGallery
                items={FIXTURE_GALLERY_ITEMS}
                bend={3}
                borderRadius={0.06}
                textColor="#ffffff"
                font="600 24px Playfair Display, serif"
                scrollSpeed={2}
                scrollEase={0.05}
              />
            }
          >
            <Switch>
              <Match when={catalogError}>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
                  <p className="text-sm text-red-400">{catalogError}</p>
                </div>
              </Match>
              <Match when={hasResults}>
                <CircularGallery
                  items={filteredBooks.map((b) => ({ image: coverUrl(b.isbn), text: b.title, id: b.id }))}
                  bend={Math.min(6, Math.max(2, 10 / Math.sqrt(Math.max(filteredBooks.length, 1))))}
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
              </Match>
              <Match when={true}>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
                  <span className="text-2xl">🔍</span>
                  <p className="text-lg font-medium text-white">No books found</p>
                  <p className="text-sm text-stone-300">
                    Nothing matches &ldquo;{searchQuery}&rdquo; — try another title.
                  </p>
                </div>
              </Match>
            </Switch>
          </Skeleton>
        </div>
      </main>

      <footer className="relative z-10 flex-shrink-0 px-6 py-3 text-center text-xs text-stone-500">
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
        <BookDetailModal book={selectedBook} onClose={() => setSelectedBook(null)} />
      )}
      <ReturnBookButton />
    </PageShell>
  )
}
