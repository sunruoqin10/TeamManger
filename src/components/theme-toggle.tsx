import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label="切换主题"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="relative h-7 w-14 rounded-full border border-input bg-secondary p-0 transition-colors hover:bg-secondary/80"
    >
      <span
        className={`absolute top-0.5 left-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-background text-amber-500 shadow-md transition-transform duration-300 dark:bg-primary dark:text-primary-foreground ${
          isDark ? "translate-x-7" : "translate-x-0"
        }`}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5" />
        ) : (
          <Sun className="h-3.5 w-3.5" />
        )}
      </span>
    </Button>
  );
}
