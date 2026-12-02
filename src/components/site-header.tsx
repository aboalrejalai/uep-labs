"use client"

import { usePathname } from "next/navigation"
import { ChevronLeft } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { pageTitle } from "@/components/app-nav"

// The Takwin club app's header (components/site-header.tsx): sidebar trigger, separator, breadcrumb.
export function SiteHeader() {
  const pathname = usePathname()
  const title = pageTitle(pathname)

  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <div className="flex min-w-0 items-center gap-2 px-4">
        <SidebarTrigger className="-ms-1" />
        <Separator orientation="vertical" className="me-2 h-4!" />
        <nav aria-label="مسار التنقل" className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <span className="hidden truncate md:block">UEP Labs</span>
          <ChevronLeft className="hidden size-3.5 md:block" />
          <span className="truncate font-medium text-foreground">{title}</span>
        </nav>
      </div>
    </header>
  )
}
