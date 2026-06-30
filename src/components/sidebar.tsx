import { WaveLogo } from "@/components/wave-logo";
import { SidebarNav } from "@/components/sidebar-nav";
import { SidebarTeams } from "@/components/sidebar-teams";
import { SidebarUser } from "@/components/sidebar-user";
import { ThemeToggle } from "@/components/theme-toggle";

export function Sidebar() {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-border bg-background">
      <div className="flex items-center justify-between px-4 py-5">
        <WaveLogo className="h-8 w-auto" />
        <ThemeToggle />
      </div>

      <nav className="flex-1 overflow-y-auto px-3" aria-label="主导航">
        <SidebarNav />
        <SidebarTeams />
      </nav>

      <SidebarUser />
    </aside>
  );
}
