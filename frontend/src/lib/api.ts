const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3211'

export interface BookStatus {
  id: string
  title: string
  author: string
  isbn: string
  copies: number
  activeBorrows: number
  availableCopies: number
}

export interface Borrower {
  id: string
  name: string
}

export interface AuthUser {
  id: string
  name: string
  email: string
  roles: string[]
}

export interface LoginResult {
  user: AuthUser
}

export interface AdminUser {
  id: string
  name: string
  email: string
  phone: string | null
  roles: { role: { name: string } }[]
}

export interface Book {
  id: string
  title: string
  author: string
  isbn: string | null
  copies: number
}

export interface BorrowRecord {
  id: string
  bookUuid: string
  userId: string
  dateBorrowed: string
  borrowPeriod: number
  returnedAt: string | null
  book: { id: string; title: string; author: string; isbn: string }
  user?: { id: string; name: string; email: string; phone: string | null }
}

class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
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
  return res.json() as Promise<T>
}

export function getBookStatus(isbn: string): Promise<BookStatus> {
  return request(`/books/isbn/${isbn}`)
}

export function getBorrowers(): Promise<Borrower[]> {
  return request('/users/borrowers')
}

export function login(username: string, password: string): Promise<LoginResult> {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function logout(): Promise<void> {
  return request('/auth/logout', { method: 'POST' })
}

export function lendBook(data: {
  bookId: string
  userId: string
  borrowPeriod: number
}): Promise<BorrowRecord> {
  return request('/borrowed/lend', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function getMyBorrows(): Promise<BorrowRecord[]> {
  return request('/borrowed/me')
}

export function getAllBorrows(): Promise<BorrowRecord[]> {
  return request('/borrowed')
}

export function returnBorrow(borrowId: string): Promise<BorrowRecord> {
  return request(`/borrowed/${borrowId}/return`, { method: 'PATCH' })
}

export function getAllUsers(): Promise<AdminUser[]> {
  return request('/users')
}

export function updateUser(
  id: string,
  data: { name?: string; email?: string; phone?: string },
): Promise<AdminUser> {
  return request(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function changeUserRole(id: string, role: string): Promise<AdminUser> {
  return request(`/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  })
}

export function getBooks(search?: string): Promise<Book[]> {
  const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
  return request(`/books${query}`)
}

export function createBook(data: {
  title: string
  author: string
  isbn?: string
  copies?: number
}): Promise<Book> {
  return request('/books', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateBook(
  id: string,
  data: { title?: string; author?: string; isbn?: string; copies?: number },
): Promise<Book> {
  return request(`/books/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export { ApiError }
