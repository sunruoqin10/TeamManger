import { useState, type SyntheticEvent } from "react";
import { LogOut } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth-provider";

const REMOTE_AVATAR = "https://i.pravatar.cc/64?img=12";

const FALLBACK_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
      `<circle cx="32" cy="32" r="32" fill="#94a3b8"/>` +
      `<text x="32" y="40" text-anchor="middle" fill="white" ` +
      `font-family="system-ui, sans-serif" font-size="24" font-weight="600">TC</text>` +
      `</svg>`
  );

export function SidebarUser() {
  const [src, setSrc] = useState(REMOTE_AVATAR);
  const { logout } = useAuth();

  return (
    <div className="flex items-center gap-1 border-t border-border p-2">
      <Link
        to="/profile"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-2 -mx-1 hover:bg-accent/50 transition-colors"
      >
        <img
          src={src}
          alt=""
          className="h-9 w-9 shrink-0 rounded-full bg-muted object-cover"
          loading="lazy"
          onError={(e: SyntheticEvent<HTMLImageElement>) => {
            if (e.currentTarget.src !== FALLBACK_AVATAR) {
              setSrc(FALLBACK_AVATAR);
            }
          }}
        />
        <span className="truncate text-sm font-semibold text-foreground">
          Tom Cook
        </span>
      </Link>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="退出登录"
        onClick={logout}
        className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
      >
        <LogOut className="h-4 w-4" />
      </Button>
    </div>
  );
}
