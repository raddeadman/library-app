import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import type { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { Show } from '@/lib/control-flow'
import { Skeleton } from 'boneyard-js/react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  getUsersControllerFindAllQueryKey,
  useUsersControllerFindAll,
  useUsersControllerSetRoles,
  useUsersControllerUpdate,
} from '@/lib/api/generated/users/users'
import type { UserDto } from '@/lib/api/generated/models'
import { ApiError } from '@/lib/custom-fetch'
import { Role, ROLES } from '@/lib/roles'

const editUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().min(1, 'Email is required').email('Invalid email'),
  phone: z.string().optional(),
  roles: z.array(z.enum(ROLES)).min(1, 'At least one role is required'),
})

type EditUserFormValues = z.infer<typeof editUserSchema>

function sameRoleSet(a: string[], b: string[]) {
  if (a.length !== b.length) return false
  const sortedA = [...a].sort()
  const sortedB = [...b].sort()
  return sortedA.every((role, index) => role === sortedB[index])
}

// Rendered only while boneyard's capture browser snapshots this table
// (the real users query can't resolve during that pass).
const FIXTURE_USERS: UserDto[] = [
  {
    id: 'fixture-1',
    name: 'Sample User One',
    email: 'sample.one@example.com',
    phone: '555-0100',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    roles: [{ id: 'fixture-role-1', userId: 'fixture-1', roleId: 'fixture-role', role: { id: 'fixture-role', name: Role.USER } }],
  },
  {
    id: 'fixture-2',
    name: 'Sample User Two',
    email: 'sample.two@example.com',
    phone: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    roles: [{ id: 'fixture-role-2', userId: 'fixture-2', roleId: 'fixture-role', role: { id: 'fixture-role', name: Role.LIBRARIAN } }],
  },
  {
    id: 'fixture-3',
    name: 'Sample User Three',
    email: 'sample.three@example.com',
    phone: '555-0102',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    roles: [{ id: 'fixture-role-3', userId: 'fixture-3', roleId: 'fixture-role', role: { id: 'fixture-role', name: Role.ADMIN } }],
  },
]

function UsersFixtureTable() {
  return (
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
          {FIXTURE_USERS.map((user) => (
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
                  className="h-auto bg-amber-50/10 px-3 py-1.5 text-xs font-medium text-stone-100 hover:bg-amber-50/20"
                >
                  Edit
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function UserRow({ user, onEdit }: { user: UserDto; onEdit: (user: UserDto) => void }) {
  return (
    <TableRow className="border-amber-100/10 hover:bg-amber-50/5">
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
          onClick={() => onEdit(user)}
          className="h-auto bg-amber-50/10 px-3 py-1.5 text-xs font-medium text-stone-100 hover:bg-amber-50/20"
        >
          Edit
        </Button>
      </TableCell>
    </TableRow>
  )
}

interface UserEditRowProps {
  form: UseFormReturn<EditUserFormValues>
  saving: boolean
  saveError: unknown
  onSave: (values: EditUserFormValues) => void
  onCancel: () => void
}

function UserEditRow({ form, saving, saveError, onSave, onCancel }: UserEditRowProps) {
  return (
    <TableRow className="border-amber-100/10 bg-amber-50/5 hover:bg-amber-50/5">
      <TableCell colSpan={5}>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel className="text-xs text-stone-400">Name</FieldLabel>
              <Input
                {...form.register('name')}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
              />
              <FieldError errors={[form.formState.errors.name]} />
            </Field>
            <Field>
              <FieldLabel className="text-xs text-stone-400">Email</FieldLabel>
              <Input
                type="email"
                {...form.register('email')}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
              />
              <FieldError errors={[form.formState.errors.email]} />
            </Field>
            <Field>
              <FieldLabel className="text-xs text-stone-400">Phone</FieldLabel>
              <Input
                {...form.register('phone')}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2 text-sm text-stone-100 focus-visible:border-amber-600/60"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs text-stone-400">Roles</FieldLabel>
              <Controller
                control={form.control}
                name="roles"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-4 rounded-md border border-amber-100/10 bg-amber-50/5 px-3 py-2">
                    {ROLES.map((r) => {
                      const checked = field.value.includes(r)
                      return (
                        <label key={r} className="flex items-center gap-2 text-sm text-stone-100">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(next) => {
                              if (next) {
                                field.onChange([...field.value, r])
                              } else {
                                field.onChange(field.value.filter((role) => role !== r))
                              }
                            }}
                          />
                          {r}
                        </label>
                      )
                    })}
                  </div>
                )}
              />
              <FieldError errors={[form.formState.errors.roles]} />
            </Field>
          </div>

          {saveError ? (
            <p className="text-sm text-red-400">
              {saveError instanceof ApiError ? saveError.message : 'Could not save user'}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button
              type="button"
              disabled={saving}
              onClick={form.handleSubmit(onSave)}
              className="h-auto bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              {saving ? 'Saving…' : 'Save'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              className="h-auto bg-amber-50/10 px-4 py-2 text-sm font-medium text-stone-200 hover:bg-amber-50/20"
            >
              Cancel
            </Button>
          </div>
        </div>
      </TableCell>
    </TableRow>
  )
}

export function UsersTab() {
  const queryClient = useQueryClient()
  const {
    data,
    isLoading: loading,
    error: queryError,
  } = useUsersControllerFindAll()
  const users = data?.items ?? []
  const error = queryError instanceof ApiError ? queryError.message : queryError ? 'Failed to load users' : null

  const [editingId, setEditingId] = useState<string | null>(null)

  const updateMutation = useUsersControllerUpdate<unknown>()
  const setRolesMutation = useUsersControllerSetRoles<unknown>()
  const saving = updateMutation.isPending || setRolesMutation.isPending
  const saveError = updateMutation.error ?? setRolesMutation.error

  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: { name: '', email: '', phone: '', roles: [Role.USER] },
  })

  function startEdit(user: UserDto) {
    setEditingId(user.id)
    form.reset({
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      roles: user.roles.map((r) => r.role.name) as EditUserFormValues['roles'],
    })
  }

  async function onSave(user: UserDto, values: EditUserFormValues) {
    try {
      await updateMutation.mutateAsync({
        id: user.id,
        data: { name: values.name, email: values.email, phone: values.phone },
      })
      const currentRoles = user.roles.map((r) => r.role.name)
      if (!sameRoleSet(values.roles, currentRoles)) {
        await setRolesMutation.mutateAsync({ id: user.id, data: { roles: values.roles } })
      }
      setEditingId(null)
      queryClient.invalidateQueries({ queryKey: getUsersControllerFindAllQueryKey() })
    } catch {
      // updateMutation/setRolesMutation already carry the failure in their `error` state
    }
  }

  return (
    <div>
      <Skeleton
        name="admin-users-table"
        loading={loading}
        fallback={
          <div className="space-y-3">
            <div className="h-14 w-full rounded-xl bg-amber-50/5" />
            <div className="h-14 w-full rounded-xl bg-amber-50/5" />
            <div className="h-14 w-full rounded-xl bg-amber-50/5" />
          </div>
        }
        fixture={<UsersFixtureTable />}
      >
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
            {users.map((user) => (
              <Show
                key={user.id}
                when={editingId === user.id}
                fallback={<UserRow user={user} onEdit={startEdit} />}
              >
                <UserEditRow
                  form={form}
                  saving={saving}
                  saveError={saveError}
                  onSave={(values) => onSave(user, values)}
                  onCancel={() => setEditingId(null)}
                />
              </Show>
            ))}
          </TableBody>
          </Table>
        </div>
      </Skeleton>
    </div>
  )
}
