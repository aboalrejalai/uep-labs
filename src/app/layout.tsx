import type { Metadata } from "next"
import "@fontsource/ibm-plex-sans-arabic/400.css"
import "@fontsource/ibm-plex-sans-arabic/500.css"
import "@fontsource/ibm-plex-sans-arabic/600.css"
import "@fontsource/ibm-plex-sans-arabic/700.css"
import "@fontsource/aref-ruqaa-ink/400.css"
import "@fontsource/aref-ruqaa-ink/700.css"
import "katex/dist/katex.min.css"
import "./globals.css"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "UEP Labs · السبورة الذكية",
  description: "اسأل أي سؤال، وتشرحه لك السبورة الذكية بالصوت والكتابة والمعمل ثلاثي الأبعاد.",
}

// Same frame as the Takwin club app's DashboardLayout (App.tsx): sidebar + inset with header.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <TooltipProvider delayDuration={0}>
          <SidebarProvider className="h-[100dvh] min-h-0 overflow-hidden bg-background font-sans text-foreground">
            <AppSidebar />
            <SidebarInset className="min-w-0 overflow-hidden">
              <SiteHeader />
              <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
                <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">{children}</div>
              </main>
            </SidebarInset>
          </SidebarProvider>
        </TooltipProvider>
      </body>
    </html>
  )
}
