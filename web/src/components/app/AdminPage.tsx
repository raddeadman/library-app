import { BarChart3, BookOpen, ChevronLeft, Users as UsersIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { BooksTab } from '@/components/app/admin/BooksTab'
import { UsersTab } from '@/components/app/admin/UsersTab'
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

const SECTIONS = [
  { key: 'users', label: 'Users', icon: UsersIcon },
  { key: 'books', label: 'Books', icon: BookOpen },
] as const

type SectionKey = (typeof SECTIONS)[number]['key']

function isSectionKey(value: string | null): value is SectionKey {
  return SECTIONS.some((s) => s.key === value)
}

export function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const tab: SectionKey = isSectionKey(requestedTab) ? requestedTab : 'users'

  function setTab(next: SectionKey) {
    setSearchParams({ tab: next })
  }

  return (
    <div className="relative min-h-full bg-[#241a10]">
      <div aria-hidden className="tablet-texture pointer-events-none fixed inset-0" />

      <SidebarProvider className="relative z-10 min-h-full items-stretch bg-transparent text-stone-100">
        <Sidebar className="border-amber-100/10 bg-[#1c130c] text-stone-100" collapsible="icon">
          <SidebarHeader>
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-stone-400 transition hover:bg-amber-50/5 hover:text-white"
            >
              <ChevronLeft className="size-4" />
              <span className="group-data-[collapsible=icon]:hidden">Reading room</span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="text-stone-500">Manage</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {SECTIONS.map(({ key, label, icon: Icon }) => (
                    <SidebarMenuItem key={key}>
                      <SidebarMenuButton
                        isActive={tab === key}
                        tooltip={label}
                        onClick={() => setTab(key)}
                        className="data-active:bg-red-800 data-active:font-medium data-active:text-white data-active:hover:bg-red-800"
                      >
                        <Icon className="size-4" />
                        <span>{label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel className="text-stone-500">Insights</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton tooltip="Stats" render={<Link to="/stats" />}>
                      <BarChart3 className="size-4" />
                      <span>Stats</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <SidebarInset className="bg-transparent">
          <header className="flex items-center gap-3 px-6 pt-10 sm:pt-14">
            <SidebarTrigger className="text-stone-400 hover:bg-amber-50/10 hover:text-white" />
            <h1 className="font-display bg-gradient-to-b from-amber-100 to-amber-200/70 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
              Administration
            </h1>
          </header>

          <div className="px-6 pt-8 pb-24">{tab === 'users' ? <UsersTab /> : <BooksTab />}</div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}
