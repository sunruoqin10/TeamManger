import { useState } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";

import { Sidebar } from "@/components/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { TeamFormDialog } from "@/components/team-form-dialog";
import { useTeams } from "@/components/teams-provider";
import { resolveMembers, type TeamMember } from "@/data/teams";
import { cn } from "@/lib/utils";

function MemberAvatar({ member }: { member: TeamMember }) {
  return (
    <Avatar className={cn("h-10 w-10 text-sm", member.color)}>
      <AvatarFallback
        className={cn(
          "bg-transparent text-sm font-semibold text-white",
          member.color
        )}
      >
        {member.initials}
      </AvatarFallback>
    </Avatar>
  );
}

function PresenceStatus({ member }: { member: TeamMember }) {
  if (member.online) {
    return (
      <div className="mt-0.5 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
        <span>在线</span>
      </div>
    );
  }
  return (
    <div className="mt-0.5 text-xs text-muted-foreground">
      最后出现于 {member.lastSeen}
    </div>
  );
}

function MemberRow({ member }: { member: TeamMember }) {
  return (
    <li>
      <Link
        to="#"
        onClick={(e) => e.preventDefault()}
        className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-accent/30 sm:p-5"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <MemberAvatar member={member} />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">{member.name}</div>
            <div className="truncate text-sm text-muted-foreground">{member.email}</div>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-sm font-medium text-foreground">{member.role}</div>
            <PresenceStatus member={member} />
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
      </Link>
    </li>
  );
}

export default function TeamDetailPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { teams, update } = useTeams();
  const team = teams.find((t) => t.slug === teamId);
  const [editOpen, setEditOpen] = useState(false);

  if (!team) {
    return <Navigate to="/teams" replace />;
  }

  const members = resolveMembers(team);

  return (
    <div className="grid h-screen grid-cols-[auto_1fr] bg-background text-foreground overflow-hidden transition-colors duration-300">
      <Sidebar />
      <main className="overflow-y-auto">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/teams"
              className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              返回团队
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              编辑
            </Button>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">{team.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {members.length} 名成员 · {team.meta}
            </p>
          </div>

          <ul className="overflow-hidden rounded-lg border border-border bg-background">
            {members.map((m) => (
              <MemberRow key={m.id} member={m} />
            ))}
          </ul>
        </div>
      </main>

      <TeamFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        team={team}
        existingNames={teams.map((t) => t.name)}
        onSubmit={(input) => {
          update(team.id, input);
          setEditOpen(false);
        }}
      />
    </div>
  );
}
