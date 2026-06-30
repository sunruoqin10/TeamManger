import {
  CalendarDays,
  FileText,
  Folder,
  Home,
  PieChart,
  Users,
  type LucideIcon,
} from "lucide-react";
import { NavLink } from "react-router-dom";

import { cn } from "@/lib/utils";

type NavItemDef = {
  name: string;
  icon: LucideIcon;
  to?: string;
};

const ITEMS: NavItemDef[] = [
  { name: "仪表板", icon: Home, to: "/home" },
  { name: "团队", icon: Users, to: "/teams" },
  { name: "项目", icon: Folder },
  { name: "日历", icon: CalendarDays },
  { name: "文档", icon: FileText },
  { name: "报告", icon: PieChart },
];

function NavItem({ name, icon: Icon, to }: NavItemDef) {
  if (to) {
    return (
      <NavLink
        to={to}
        end
        className={({ isActive }) =>
          cn(
            "group flex gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            isActive
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
          )
        }
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>{name}</span>
      </NavLink>
    );
  }

  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      className={cn(
        "group flex gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
      )}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{name}</span>
    </a>
  );
}

export function SidebarNav() {
  return (
    <ul className="space-y-0.5">
      {ITEMS.map((item) => (
        <li key={item.name}>
          <NavItem {...item} />
        </li>
      ))}
    </ul>
  );
}
