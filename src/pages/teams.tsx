import { Users } from "lucide-react";

import { Sidebar } from "@/components/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StackMember = { initials: string; color: string };

type TeamRow = {
  id: number;
  name: string;
  meta: string;
  members: StackMember[];
};

const COLORS = [
  "bg-rose-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-cyan-500",
  "bg-orange-500",
];

const MEMBERS_POOL: StackMember[] = [
  { initials: "LA", color: COLORS[0] },
  { initials: "MF", color: COLORS[1] },
  { initials: "DV", color: COLORS[2] },
  { initials: "LW", color: COLORS[3] },
  { initials: "CH", color: COLORS[4] },
  { initials: "JS", color: COLORS[5] },
  { initials: "TP", color: COLORS[6] },
];

function pickMembers(seed: number, count: number): StackMember[] {
  const out: StackMember[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(MEMBERS_POOL[(seed + i) % MEMBERS_POOL.length]);
  }
  return out;
}

const ROWS: TeamRow[] = [
  { id: 1, name: "Heroicons",     meta: "更新于 2天前", members: pickMembers(0, 4) },
  { id: 2, name: "Tailwind Labs", meta: "更新于 2天前", members: pickMembers(2, 3) },
  { id: 3, name: "Workcation",    meta: "更新于 3天前", members: pickMembers(1, 4) },
  { id: 4, name: "Heroicons",     meta: "更新于 5天前", members: pickMembers(3, 2) },
  { id: 5, name: "Tailwind Labs", meta: "更新于 5天前", members: pickMembers(4, 4) },
];

function StackedAvatars({ members }: { members: StackMember[] }) {
  return (
    <div className="flex -space-x-2">
      {members.map((m, idx) => (
        <Avatar
          key={`${m.initials}-${idx}`}
          className={cn(
            "h-7 w-7 ring-2 ring-background text-[10px]",
            m.color
          )}
        >
          <AvatarFallback
            className={cn(
              "bg-transparent text-[10px] font-semibold text-white",
              m.color
            )}
          >
            {m.initials}
          </AvatarFallback>
        </Avatar>
      ))}
    </div>
  );
}

function StatusIcon({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-1.5 text-muted-foreground">
      <Users className="h-5 w-5" aria-hidden="true" />
      <span className="text-sm font-medium tabular-nums">{count}</span>
    </div>
  );
}

function TeamRowItem({ row }: { row: TeamRow }) {
  return (
    <li className="flex items-center justify-between gap-6 p-4 transition-colors hover:bg-accent/30 sm:p-5">
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="truncate text-sm font-semibold text-foreground">
          {row.name}
        </h3>
        <p className="text-sm text-muted-foreground">{row.meta}</p>
      </div>
      <div className="flex shrink-0 items-center gap-6">
        <StackedAvatars members={row.members} />
        <StatusIcon count={row.members.length} />
      </div>
    </li>
  );
}

export default function TeamsPage() {
  return (
    <div className="grid h-screen grid-cols-[auto_1fr] bg-background text-foreground overflow-hidden transition-colors duration-300">
      <Sidebar />
      <main className="overflow-y-auto">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6 sm:p-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">团队</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              你的团队最近动态。
            </p>
          </div>

          <Card>
            <ul className="divide-y divide-border">
              {ROWS.map((row) => (
                <TeamRowItem key={row.id} row={row} />
              ))}
            </ul>
          </Card>
        </div>
      </main>
    </div>
  );
}
