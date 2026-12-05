"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { isNavActive, type NavGroup } from "@/components/app-nav"

// Copied from the Takwin club app (components/nav-main.tsx), with next/link in place of react-router.
// Active item: Soft subtle fill plus a pill at the start edge (takwin-soft app-shell recipe).
export const ACTIVE_CLASS =
  "relative data-active:bg-primary/10 data-active:text-primary data-active:font-semibold data-active:before:absolute data-active:before:start-0 data-active:before:top-1.5 data-active:before:h-5 data-active:before:w-[3px] data-active:before:rounded-full data-active:before:bg-primary group-data-[collapsible=icon]:data-active:before:hidden"

export function NavMain({ groups, onNavigate }: { groups: NavGroup[]; onNavigate: () => void }) {
  const pathname = usePathname()

  return (
    <>
      {groups.map((group) => (
        <SidebarGroup key={group.id}>
          <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
          <SidebarMenu>
            {group.items.map((item) => (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton
                  asChild
                  tooltip={item.title}
                  isActive={isNavActive(item.path, pathname)}
                  className={ACTIVE_CLASS}
                >
                  <Link href={item.path} onClick={onNavigate}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  )
}
