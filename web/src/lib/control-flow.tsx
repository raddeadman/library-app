import { Children, isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'

/**
 * Declarative JSX control flow, SolidJS-style, no dependency.
 * Use these for data-present / mode branching -- NOT for loading states,
 * which boneyard/shadcn Skeleton owns.
 */

type ShowChildren<T> = ReactNode | ((value: T) => ReactNode)

interface ShowProps<T> {
  /** Rendered only when this is truthy (non-null/non-false/non-undefined). */
  when: T
  /** Rendered when `when` is falsy. */
  fallback?: ReactNode
  /**
   * A plain node, or a function that receives the narrowed `when` value --
   * so `when={maybeThing}` type-narrows to a defined value inside the callback.
   */
  children: ShowChildren<NonNullable<T>>
}

export function Show<T>({ when, fallback = null, children }: ShowProps<T>): ReactElement {
  if (!when) return <>{fallback}</>
  return <>{typeof children === 'function' ? children(when as NonNullable<T>) : children}</>
}

interface MatchProps {
  /** Truthy value marks this branch as eligible. */
  when: unknown
  children: ReactNode
}

/**
 * A branch inside `<Switch>`. Rendered on its own it produces nothing --
 * `<Switch>` reads its props to decide which single branch wins.
 */
export function Match(_props: MatchProps): ReactElement | null {
  return null
}

interface SwitchProps {
  /** Rendered when no `<Match>` matches. */
  fallback?: ReactNode
  children: ReactNode
}

export function Switch({ fallback = null, children }: SwitchProps): ReactElement {
  let chosen: ReactNode = null
  let found = false
  Children.forEach(children, (child) => {
    if (found) return
    if (isValidElement<MatchProps>(child) && child.type === Match && child.props.when) {
      chosen = child.props.children
      found = true
    }
  })
  return <>{found ? chosen : fallback}</>
}
