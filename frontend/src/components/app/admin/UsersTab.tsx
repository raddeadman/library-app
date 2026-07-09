import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { changeUserRole, getAllUsers, updateUser } from '@/lib/api'
import type { AdminUser } from '@/lib/api'

const ROLES = ['ADMIN', 'LIBRARIAN', 'USER']

export function UsersTab() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'USER' })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  function loadUsers() {
    setLoading(true)
    setError(null)
    getAllUsers()
      .then(setUsers)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load users'))
      .finally(() => setLoading(false))
  }

  useEffect(loadUsers, [])

  function startEdit(user: AdminUser) {
    setEditingId(user.id)
    setSaveError(null)
    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      role: user.roles[0]?.role.name ?? 'USER',
    })
  }

  async function handleSave(user: AdminUser) {
    setSaving(true)
    setSaveError(null)
    try {
      await updateUser(user.id, { name: form.name, email: form.email, phone: form.phone })
      const currentRole = user.roles[0]?.role.name
      if (form.role !== currentRole) {
        await changeUserRole(user.id, form.role)
      }
      setEditingId(null)
      loadUsers()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save user')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 w-full bg-amber-50/5" />
        <Skeleton className="h-14 w-full bg-amber-50/5" />
        <Skeleton className="h-14 w-full bg-amber-50/5" />
      </div>
    )
  }

  return (
    <div>
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-amber-100/10">
        <Table>
          <TableHeader>
            <TableRow className="border-amber-100/10 hover:bg-transparent">
              <TableHead className="text-stone-400">Name</TableHead>
              <TableHead className="text-stone-400">Email</TableHead>
              <TableHead className="text-stone-400">Phone</TableHead>
              <TableHead className="text-stone-400">Role</TableHead>
              <TableHead className="text-right text-stone-400">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) =>
              editingId === user.id ? (
                <TableRow key={user.id} className="border-amber-100/10 bg-amber-50/5 hover:bg-amber-50/5">
                  <TableCell colSpan={5}>
                    <div className="space-y-3 py-2">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <Label className="mb-1 text-xs text-stone-400">Name</Label>
                          <Input
                            required
                            value={form.name}
                            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                            className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                          />
                        </div>
                        <div>
                          <Label className="mb-1 text-xs text-stone-400">Email</Label>
                          <Input
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                            className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                          />
                        </div>
                        <div>
                          <Label className="mb-1 text-xs text-stone-400">Phone</Label>
                          <Input
                            value={form.phone}
                            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                            className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
                          />
                        </div>
                        <div>
                          <Label className="mb-1 text-xs text-stone-400">Role</Label>
                          <Select
                            value={form.role}
                            onValueChange={(role) => setForm((f) => ({ ...f, role: role ?? f.role }))}
                          >
                            <SelectTrigger className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="border-amber-100/10 bg-[#1c130c] text-stone-100">
                              {ROLES.map((r) => (
                                <SelectItem key={r} value={r}>
                                  {r}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {saveError && <p className="text-sm text-red-400">{saveError}</p>}

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          disabled={saving || !form.name || !form.email}
                          onClick={() => handleSave(user)}
                          className="h-auto bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                        >
                          {saving ? 'Saving…' : 'Save'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setEditingId(null)}
                          className="h-auto bg-amber-50/10 px-4 py-2 text-sm font-medium text-stone-200 hover:bg-amber-50/20"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow key={user.id} className="border-amber-100/10 hover:bg-amber-50/5">
                  <TableCell className="font-medium text-stone-100">{user.name}</TableCell>
                  <TableCell className="text-stone-400">{user.email}</TableCell>
                  <TableCell className="text-stone-400">{user.phone ?? '—'}</TableCell>
                  <TableCell>
                    <span className="inline-block rounded-full bg-amber-50/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-stone-300">
                      {user.roles.map((r) => r.role.name).join(', ') || 'No role'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => startEdit(user)}
                      className="h-auto bg-amber-50/10 px-3 py-1.5 text-xs font-medium text-stone-100 hover:bg-amber-50/20"
                    >
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ),
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
