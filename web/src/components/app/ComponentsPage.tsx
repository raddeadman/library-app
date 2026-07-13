import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { BookOpen, Check, ChevronsUpDown, Mail, Users as UsersIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const BOOK_OPTIONS = ['The Left Hand of Darkness', 'Kindred', 'Piranesi', 'The Fifth Season']

const CHART_DATA = [
  { month: 'Jan', loans: 4 },
  { month: 'Feb', loans: 9 },
  { month: 'Mar', loans: 6 },
  { month: 'Apr', loans: 12 },
  { month: 'May', loans: 8 },
]

const chartConfig = {
  loans: { label: 'Loans', color: 'var(--chart-1)' },
} satisfies ChartConfig

function Demo({ name, description, children }: { name: string; description: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-amber-100/10 bg-amber-50/5 p-6">
      <h2 className="font-display text-lg font-bold text-amber-100">{name}</h2>
      <p className="mt-1 text-sm text-stone-500">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function ComponentsPage() {
  const [checked, setChecked] = useState(false)
  const [selectValue, setSelectValue] = useState('librarian')
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [tab, setTab] = useState('users')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [comboboxOpen, setComboboxOpen] = useState(false)
  const [selectedBook, setSelectedBook] = useState(BOOK_OPTIONS[0])

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-black">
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
          Components
        </h1>
        <p className="mt-2 text-sm text-stone-500">Every primitive in the kit, one by one.</p>

        <div className="mt-8 space-y-8">
          <Demo name="Button" description="Variants and sizes.">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Default</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="link">Link</Button>
            </div>
          </Demo>

          <Demo name="Badge" description="Status labels.">
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge className="bg-emerald-500/15 text-emerald-400">Returned</Badge>
              <Badge className="bg-stone-700/50 text-stone-400">Overdue</Badge>
            </div>
          </Demo>

          <Demo name="Input" description="Text input.">
            <Input placeholder="Search the catalog…" className="max-w-sm" />
          </Demo>

          <Demo name="Textarea" description="Multi-line text input.">
            <Textarea placeholder="Notes on this book…" className="max-w-sm" />
          </Demo>

          <Demo name="Label" description="Form field label, paired with a control.">
            <div className="flex max-w-sm flex-col gap-1.5">
              <Label htmlFor="components-demo-label">Member name</Label>
              <Input id="components-demo-label" placeholder="Ada Lovelace" />
            </div>
          </Demo>

          <Demo name="Field" description="Form field wrapper with label + validation error.">
            <Field className="max-w-sm">
              <FieldLabel htmlFor="components-demo-field">Email</FieldLabel>
              <Input id="components-demo-field" type="email" defaultValue="not-an-email" aria-invalid />
              <FieldError errors={[{ message: 'Enter a valid email address.' }]} />
            </Field>
          </Demo>

          <Demo name="Input Group" description="Input with an addon slot.">
            <InputGroup className="max-w-sm">
              <InputGroupAddon>
                <Mail />
              </InputGroupAddon>
              <InputGroupInput placeholder="you@library.org" />
            </InputGroup>
          </Demo>

          <Demo name="Checkbox" description="Boolean toggle, paired with a label.">
            <div className="flex items-center gap-2">
              <Checkbox id="components-demo-checkbox" checked={checked} onCheckedChange={setChecked} />
              <Label htmlFor="components-demo-checkbox">Notify me when this book is returned</Label>
            </div>
          </Demo>

          <Demo name="Select" description="Native-free dropdown select.">
            <Select value={selectValue} onValueChange={(value) => value && setSelectValue(value)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="librarian">Librarian</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
          </Demo>

          <Demo name="Calendar" description="Date grid, the base of the day picker. Month and year are clickable dropdowns.">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              captionLayout="dropdown"
              className="rounded-xl border border-amber-100/10 bg-[#1c130c] p-0"
            />
          </Demo>

          <Demo name="Popover" description="Floating panel anchored to a trigger.">
            <Popover>
              <PopoverTrigger render={<Button variant="outline" />}>Open popover</PopoverTrigger>
              <PopoverContent className="w-64 border-amber-100/10 bg-[#1c130c] text-sm text-stone-300">
                Due-date pickers and comboboxes both build on this.
              </PopoverContent>
            </Popover>
          </Demo>

          <Demo name="Command (Combobox)" description="Popover + Command, the search-select used in the lend flow.">
            <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className="w-64 justify-between font-normal"
                  />
                }
              >
                {selectedBook}
                <ChevronsUpDown className="size-4 text-stone-400" />
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 border-amber-100/10 bg-[#1c130c] p-0">
                <Command>
                  <CommandInput placeholder="Search books…" className="text-stone-100" />
                  <CommandList>
                    <CommandEmpty className="py-4 text-sm text-stone-500">No book found.</CommandEmpty>
                    <CommandGroup>
                      {BOOK_OPTIONS.map((title) => (
                        <CommandItem
                          key={title}
                          value={title}
                          onSelect={() => {
                            setSelectedBook(title)
                            setComboboxOpen(false)
                          }}
                          className="text-stone-100 aria-selected:bg-amber-50/10"
                        >
                          <Check className={cn('size-4', selectedBook === title ? 'opacity-100' : 'opacity-0')} />
                          {title}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </Demo>

          <Demo name="Progress" description="Bounded-value bar, used for copies-available.">
            <Progress value={65} aria-label="Copies available" className="max-w-sm" />
          </Demo>

          <Demo name="Tabs" description="Section switcher.">
            <Tabs value={tab} onValueChange={setTab} className="max-w-sm">
              <TabsList>
                <TabsTrigger value="users">Users</TabsTrigger>
                <TabsTrigger value="books">Books</TabsTrigger>
              </TabsList>
              <TabsContent value="users" className="mt-3 text-sm text-stone-400">
                Manage member accounts and roles.
              </TabsContent>
              <TabsContent value="books" className="mt-3 text-sm text-stone-400">
                Manage the catalog and copy counts.
              </TabsContent>
            </Tabs>
          </Demo>

          <Demo name="Card" description="Container with header, content, and footer slots.">
            <Card className="max-w-sm border-amber-100/10 bg-[#1c130c] text-stone-100">
              <CardHeader>
                <CardTitle>Piranesi</CardTitle>
                <CardDescription>Susanna Clarke</CardDescription>
                <CardAction>
                  <Badge className="bg-emerald-500/15 text-emerald-400">Available</Badge>
                </CardAction>
              </CardHeader>
              <CardContent className="text-sm text-stone-400">3 of 4 copies available.</CardContent>
              <CardFooter>
                <Button size="sm">Lend</Button>
              </CardFooter>
            </Card>
          </Demo>

          <Demo name="Table" description="Row/column data.">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Copies</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>Kindred</TableCell>
                  <TableCell>2</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>The Fifth Season</TableCell>
                  <TableCell>1</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Demo>

          <Demo name="Dialog" description="Modal overlay.">
            <Button variant="outline" onClick={() => setDialogOpen(true)}>
              Open dialog
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogContent className="max-w-sm rounded-3xl border border-amber-100/10 bg-[#1c130c] p-6">
                <DialogTitle render={<h2 className="font-display text-lg font-bold text-amber-50" />}>
                  Confirm return
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm text-stone-400">
                  Mark this loan as returned?
                </DialogDescription>
                <DialogFooter className="mt-4">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => setDialogOpen(false)}>Confirm</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </Demo>

          <Demo name="Sheet" description="Slide-in panel, used for the mobile sidebar.">
            <Button variant="outline" onClick={() => setSheetOpen(true)}>
              Open sheet
            </Button>
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetContent side="right" className="border-amber-100/10 bg-[#1c130c] text-stone-100">
                <SheetHeader>
                  <SheetTitle className="text-amber-50">Filters</SheetTitle>
                  <SheetDescription className="text-stone-400">Narrow the catalog view.</SheetDescription>
                </SheetHeader>
              </SheetContent>
            </Sheet>
          </Demo>

          <Demo name="Sidebar" description="Collapsible nav rail, used on the admin page. Click the trigger to collapse it to icons.">
            <SidebarProvider className="relative h-64 items-stretch overflow-hidden rounded-xl border border-amber-100/10 bg-transparent text-stone-100">
              <Sidebar className="border-amber-100/10 bg-[#1c130c] text-stone-100" collapsible="icon">
                <SidebarHeader className="text-sm font-medium text-stone-300">
                  <span className="group-data-[collapsible=icon]:hidden">Library</span>
                </SidebarHeader>
                <SidebarContent>
                  <SidebarGroup>
                    <SidebarGroupLabel className="text-stone-500">Manage</SidebarGroupLabel>
                    <SidebarGroupContent>
                      <SidebarMenu>
                        <SidebarMenuItem>
                          <SidebarMenuButton
                            isActive
                            tooltip="Users"
                            className="data-active:bg-red-800 data-active:text-white"
                          >
                            <UsersIcon className="size-4" />
                            <span>Users</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                          <SidebarMenuButton tooltip="Books">
                            <BookOpen className="size-4" />
                            <span>Books</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      </SidebarMenu>
                    </SidebarGroupContent>
                  </SidebarGroup>
                </SidebarContent>
              </Sidebar>
              <SidebarInset className="flex flex-col bg-black text-sm text-stone-500">
                <div className="flex items-center gap-2 border-b border-amber-100/10 px-3 py-2">
                  <SidebarTrigger className="text-stone-400 hover:bg-amber-50/10 hover:text-white" />
                  <span className="text-stone-400">Toggle collapse</span>
                </div>
                <div className="flex flex-1 items-center justify-center">Page content</div>
              </SidebarInset>
            </SidebarProvider>
          </Demo>

          <Demo name="Tooltip" description="Hover hint.">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger render={<Button variant="outline" />}>Hover me</TooltipTrigger>
                <TooltipContent>Due in 3 days</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </Demo>

          <Demo name="Skeleton" description="Loading placeholder.">
            <div className="max-w-sm space-y-2">
              <Skeleton className="h-4 w-3/4 bg-amber-50/5" />
              <Skeleton className="h-4 w-1/2 bg-amber-50/5" />
            </div>
          </Demo>

          <Demo name="Separator" description="Divider line.">
            <div className="max-w-sm text-sm text-stone-400">
              Above
              <Separator className="my-3 bg-amber-100/10" />
              Below
            </div>
          </Demo>

          <Demo name="Chart" description="recharts wrapper, used on the stats page.">
            <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
              <BarChart data={CHART_DATA}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={28} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="loans" fill="var(--color-loans)" radius={4} />
              </BarChart>
            </ChartContainer>
          </Demo>
        </div>
      </div>
    </div>
  )
}
