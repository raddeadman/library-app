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
  accessToken: string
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
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })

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

function authHeader(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` }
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

export function lendBook(
  token: string,
  data: { bookId: string; userId: string; borrowPeriod: number },
): Promise<BorrowRecord> {
  return request('/borrowed/lend', {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(data),
  })
}

export function getMyBorrows(token: string): Promise<BorrowRecord[]> {
  return request('/borrowed/me', { headers: authHeader(token) })
}

export function getAllBorrows(token: string): Promise<BorrowRecord[]> {
  return request('/borrowed', { headers: authHeader(token) })
}

export function returnBorrow(token: string, borrowId: string): Promise<BorrowRecord> {
  return request(`/borrowed/${borrowId}/return`, {
    method: 'PATCH',
    headers: authHeader(token),
  })
}

export function getAllUsers(token: string): Promise<AdminUser[]> {
  return request('/users', { headers: authHeader(token) })
}

export function updateUser(
  token: string,
  id: string,
  data: { name?: string; email?: string; phone?: string },
): Promise<AdminUser> {
  return request(`/users/${id}`, {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify(data),
  })
}

export function changeUserRole(token: string, id: string, role: string): Promise<AdminUser> {
  return request(`/users/${id}/role`, {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify({ role }),
  })
}

export function getBooks(search?: string): Promise<Book[]> {
  const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
  return request(`/books${query}`)
}

export function createBook(
  token: string,
  data: { title: string; author: string; isbn?: string; copies?: number },
): Promise<Book> {
  return request('/books', {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(data),
  })
}

export function updateBook(
  token: string,
  id: string,
  data: { title?: string; author?: string; isbn?: string; copies?: number },
): Promise<Book> {
  return request(`/books/${id}`, {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify(data),
  })
}

export { ApiError }
