import { describe, expect, it } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Match, Show, Switch } from './control-flow'

describe('Show', () => {
  it('renders children when `when` is truthy', () => {
    const markup = renderToStaticMarkup(
      <Show when={true}>
        <span>yes</span>
      </Show>,
    )
    expect(markup).toBe('<span>yes</span>')
  })

  it('renders the fallback when `when` is falsy', () => {
    const markup = renderToStaticMarkup(
      <Show when={false} fallback={<span>no</span>}>
        <span>yes</span>
      </Show>,
    )
    expect(markup).toBe('<span>no</span>')
  })

  it('renders nothing (no fallback) when `when` is falsy', () => {
    const markup = renderToStaticMarkup(
      <Show when={null}>
        <span>yes</span>
      </Show>,
    )
    expect(markup).toBe('')
  })

  it('passes the narrowed `when` value to function children', () => {
    const value: { name: string } | null = { name: 'ada' }
    const markup = renderToStaticMarkup(
      <Show when={value}>{(v) => <span>{v.name}</span>}</Show>,
    )
    expect(markup).toBe('<span>ada</span>')
  })
})

describe('Switch / Match', () => {
  it('renders the first matching Match and nothing else', () => {
    const markup = renderToStaticMarkup(
      <Switch>
        <Match when={false}>
          <span>a</span>
        </Match>
        <Match when={true}>
          <span>b</span>
        </Match>
        <Match when={true}>
          <span>c</span>
        </Match>
      </Switch>,
    )
    expect(markup).toBe('<span>b</span>')
  })

  it('treats `<Match when={true}>` as a catch-all default', () => {
    const markup = renderToStaticMarkup(
      <Switch>
        <Match when={0}>
          <span>a</span>
        </Match>
        <Match when={true}>
          <span>default</span>
        </Match>
      </Switch>,
    )
    expect(markup).toBe('<span>default</span>')
  })

  it('renders the fallback when no Match matches', () => {
    const markup = renderToStaticMarkup(
      <Switch fallback={<span>none</span>}>
        <Match when={false}>
          <span>a</span>
        </Match>
      </Switch>,
    )
    expect(markup).toBe('<span>none</span>')
  })
})
