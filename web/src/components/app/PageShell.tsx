import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageShellProps {
  /** Additional layout classes (min-height, flex direction, padding, ...). */
  className?: string
  /**
   * The texture overlay is `absolute` by default (scrolls with the page).
   * Pass `true` for pages where the overlay should stay `fixed` to the
   * viewport instead (e.g. pages with their own internal scroll regions).
   */
  overlayFixed?: boolean
  children: ReactNode
}

/**
 * Shared page chrome: the clay-tablet background + texture overlay used by
 * every top-level page. Centralizes the `bg-background` color (see the
 * `--background` token in `index.css`) so it isn't repeated as a magic hex.
 */
export function PageShell({ className, overlayFixed = false, children }: PageShellProps) {
  return (
    <div className={cn('relative bg-background', className)}>
      <div
        aria-hidden
        className={cn('tablet-texture pointer-events-none inset-0', overlayFixed ? 'fixed' : 'absolute')}
      />
      {children}
    </div>
  )
}

interface BackLinkProps {
  className?: string
}

/** The "Back to the reading room" link used by every non-home page. */
export function BackLink({ className }: BackLinkProps) {
  return (
    <Link
      to="/"
      className={cn(
        'inline-flex items-center gap-1.5 text-sm font-medium text-stone-400 transition hover:text-white',
        className,
      )}
    >
      <ChevronLeft className="size-4" />
      Back to the reading room
    </Link>
  )
}
