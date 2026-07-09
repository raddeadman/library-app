import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { BooksTab } from '@/components/app/admin/BooksTab'
import { UsersTab } from '@/components/app/admin/UsersTab'

export function AdminPage() {
  const [tab, setTab] = useState<'users' | 'books'>('users')

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-[#241a10]">
      <div
        aria-hidden
        className="tablet-texture pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto w-full max-w-3xl px-6 pt-10 pb-24 sm:pt-14">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-400 transition hover:text-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to the reading room
        </Link>

        <h1 className="font-display mt-6 bg-gradient-to-b from-amber-100 to-amber-200/70 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
          Administration
        </h1>

        <div className="mt-6 flex gap-2">
          <Button
            type="button"
            onClick={() => setTab('users')}
            className={`h-auto rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === 'users' ? 'bg-red-800 text-white hover:bg-red-800' : 'bg-amber-50/5 text-stone-400 hover:bg-amber-50/10'
            }`}
          >
            Users
          </Button>
          <Button
            type="button"
            onClick={() => setTab('books')}
            className={`h-auto rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === 'books' ? 'bg-red-800 text-white hover:bg-red-800' : 'bg-amber-50/5 text-stone-400 hover:bg-amber-50/10'
            }`}
          >
            Books
          </Button>
        </div>

        <div className="mt-8">{tab === 'users' ? <UsersTab /> : <BooksTab />}</div>
      </div>
    </div>
  )
}
