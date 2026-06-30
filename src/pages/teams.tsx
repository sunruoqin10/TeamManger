import { Link } from "react-router-dom";
import { Users } from "lucide-react";

import { Sidebar } from "@/components/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { TEAMS, type TeamMember } from "@/data/teams";
import { cn } from "@/lib/utils";

function StackedAvatars({ members }: { members: TeamMember[] }) {
  return (
    <div className="flex -space-x-2">
      {members.slice(0, 4).map((m, idx) => (
        <Avatar
          key={`${m.initials}-${idx}`}
          className={cn("h-7 w-7 ring-2 ring-background text-[10px]", m.color)}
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

function TeamRowItem({ team }: { team: (typeof TEAMS)[number] }) {
  return (
    <li>
      <Link
        to={`/teams/${team.slug}`}
        className="flex items-center justify-between gap-6 p-4 transition-colors hover:bg-accent/30 sm:p-5"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate text-sm font-semibold text-foreground">
            {team.name}
          </h3>
          <p className="text-sm text-muted-foreground">{team.meta}</p>
        </div>
        <div className="flex shrink-0 items-center gap-6">
          <StackedAvatars members={team.members} />
          <StatusIcon count={team.members.length} />
        </div>
      </Link>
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
              {TEAMS.map((team) => (
                <TeamRowItem key={team.id} team={team} />
              ))}
            </ul>
          </Card>
        </div>
      </main>
    </div>
  );
}
