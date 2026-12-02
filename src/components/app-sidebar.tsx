"use client"

import * as React from "react"
import Link from "next/link"
import { FlaskConical } from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { NavMain } from "@/components/nav-main"
import { NAV_GROUPS } from "@/components/app-nav"

// The Takwin club app's sidebar (components/app-sidebar.tsx): right side, icon rail on iPad,
// full sidebar on wide screens. The club logo block becomes the UEP Labs mark.
export function AppSidebar() {
  const { isMobile, setOpen, setOpenMobile } = useSidebar()

  React.useEffect(() => {
    const ipad = window.matchMedia("(min-width: 768px) and (max-width: 1099px)")
    const wide = window.matchMedia("(min-width: 1100px)")
    const sync = () => {
      if (ipad.matches) setOpen(false)
      else if (wide.matches) setOpen(true)
    }
    sync()
    ipad.addEventListener("change", sync)
    wide.addEventListener("change", sync)
    return () => {
      ipad.removeEventListener("change", sync)
      wide.removeEventListener("change", sync)
    }
  }, [setOpen])

  const closeOnMobile = React.useCallback(() => {
    if (isMobile) setOpenMobile(false)
  }, [isMobile, setOpenMobile])

  return (
    <Sidebar collapsible="icon" side="right" dir="rtl">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="UEP Labs">
              <Link href="/" onClick={closeOnMobile}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <FlaskConical className="size-4" />
                </span>
                <span className="grid flex-1 text-start text-sm leading-tight">
                  <span className="truncate font-semibold">UEP Labs</span>
                  <span className="truncate text-xs text-muted-foreground">السبورة الذكية</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={NAV_GROUPS} onNavigate={closeOnMobile} />
      </SidebarContent>
      <SidebarFooter>
        <p className="px-2 pb-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          فريق UEP Labs · هاكاثون شراع 2026
        </p>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
