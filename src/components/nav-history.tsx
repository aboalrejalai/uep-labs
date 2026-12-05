"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { NotebookPen, X } from "lucide-react"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { removeFromHistory, syncHistory, useHistory } from "@/lib/history"
import { ACTIVE_CLASS } from "@/components/nav-main"

/** «دروسي»: every lesson the student asked for, newest first, to open again with its notes. */
export function NavHistory({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname()
  const history = useHistory()

  React.useEffect(() => {
    void syncHistory()
  }, [])

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>دروسي</SidebarGroupLabel>
      <SidebarMenu>
        {history.length === 0 && <p className="px-2 py-1 text-xs leading-relaxed text-muted-foreground">اسأل السبورة، وكل درس يُحفظ هنا مع ملاحظاتك لترجع له متى شئت.</p>}
        {history.map((h) => (
          <SidebarMenuItem key={h.id}>
            <SidebarMenuButton asChild tooltip={h.question || h.title} isActive={pathname === `/session/${h.id}`} className={ACTIVE_CLASS}>
              <Link href={`/session/${h.id}`} onClick={onNavigate} title={h.question || h.title}>
                <NotebookPen />
                <span>{h.title}</span>
              </Link>
            </SidebarMenuButton>
            <SidebarMenuAction showOnHover aria-label={`احذف «${h.title}» من دروسي`} onClick={() => removeFromHistory(h.id)}>
              <X />
            </SidebarMenuAction>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
