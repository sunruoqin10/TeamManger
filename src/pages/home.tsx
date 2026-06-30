import { Sidebar } from "@/components/sidebar";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <div className="grid h-screen grid-cols-[auto_1fr] bg-background text-foreground overflow-hidden transition-colors duration-300">
      <Sidebar />
      <main className="flex items-center justify-center p-8 overflow-hidden">
        <div
          aria-label="占位内容区"
          className={cn(
            "h-full w-full max-w-5xl rounded-2xl",
            "border border-dashed border-border",
            "bg-[repeating-linear-gradient(135deg,transparent,transparent_10px,hsl(var(--foreground)/0.06)_10px,hsl(var(--foreground)/0.06)_11px)]"
          )}
        />
      </main>
    </div>
  );
}
