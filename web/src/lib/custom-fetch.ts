const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3211'

export class ApiError extends Error {}

export async function customFetch<T>(url: string, options: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (res.status === 401) {
    window.dispatchEvent(new CustomEvent('auth:unauthorized'))
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body?.message) {
        message = Array.isArray(body.message) ? body.message.join(', ') : body.message
      }
    } catch {
      // response had no JSON body
    }
    throw new ApiError(message)
  }

  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/**
 * Maps a query/mutation `error` to a displayable message: the server-provided
 * message for an `ApiError`, a generic `fallback` for any other truthy error,
 * or `null` when there's no error to show.
 */
export function getErrorMessage(err: unknown, fallback: string): string | null {
  if (err instanceof ApiError) return err.message
  return err ? fallback : null
}
