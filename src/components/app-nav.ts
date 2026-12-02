import type { LucideIcon } from "lucide-react"
import { Atom, BookOpen, House, PenLine, Presentation } from "lucide-react"

// Sidebar structure, same shape as the Takwin club app: groups of flat items.
export type NavItem = { path: string; title: string; icon: LucideIcon }
export type NavGroup = { id: string; title: string; items: NavItem[] }

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "learn",
    title: "التعلّم",
    items: [
      { path: "/", title: "الرئيسية", icon: House },
      { path: "/board", title: "السبورة", icon: PenLine },
      { path: "/session/demo", title: "درس تجريبي: الدوائر", icon: Presentation },
      { path: "/session/money", title: "درس تجريبي: سيكولوجية المال", icon: BookOpen },
    ],
  },
  {
    id: "labs",
    title: "المعامل",
    items: [{ path: "/labs", title: "المعامل الافتراضية", icon: Atom }],
  },
]

export function isNavActive(path: string, pathname: string) {
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(path + "/")
}

export function pageTitle(pathname: string) {
  if (pathname.startsWith("/session/")) return "السبورة"
  for (const group of NAV_GROUPS) {
    for (const item of group.items) if (isNavActive(item.path, pathname)) return item.title
  }
  return "UEP Labs"
}
