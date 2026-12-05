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

/** «دروس الفريق»: every lesson saved on the server (anyone's), newest first, to open again at once. */
export function NavHistory({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname()
  const history = useHistory()

  // Lessons anyone on the team asked for are saved on the server; fetch new ones on open and
  // whenever the tab comes back into view.
  React.useEffect(() => {
    void syncHistory()
    const onFocus = () => void syncHistory()
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [])

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>دروس الفريق</SidebarGroupLabel>
      <SidebarMenu>
        {history.length === 0 && <p className="px-2 py-1 text-xs leading-relaxed text-muted-foreground">اسأل السبورة، وكل درس يسأله أي أحد من الفريق يُحفظ هنا ويفتح فوراً بدون انتظار.</p>}
        {history.map((h) => (
          <SidebarMenuItem key={h.id}>
            <SidebarMenuButton asChild tooltip={h.question || h.title} isActive={pathname === `/session/${h.id}`} className={ACTIVE_CLASS}>
              <Link href={`/session/${h.id}`} onClick={onNavigate} title={h.question || h.title}>
                <NotebookPen />
                <span>{h.title}</span>
              </Link>
            </SidebarMenuButton>
            <SidebarMenuAction showOnHover aria-label={`أخفِ «${h.title}» من القائمة`} onClick={() => removeFromHistory(h.id)}>
              <X />
            </SidebarMenuAction>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
