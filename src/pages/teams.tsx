import { useState } from "react";
import { Plus, Users } from "lucide-react";
import { Link } from "react-router-dom";

import { Sidebar } from "@/components/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TeamActionsMenu } from "@/components/team-actions-menu";
import { TeamFormDialog } from "@/components/team-form-dialog";
import { useTeams } from "@/components/teams-provider";
import {
  resolveMembers,
  type Team,
  type TeamMember,
} from "@/data/teams";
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

function TeamRowItem({
  team,
  onEdit,
  onDelete,
}: {
  team: Team;
  onEdit: (team: Team) => void;
  onDelete: (team: Team) => void;
}) {
  const resolved = resolveMembers(team);
  return (
    <li>
      <div className="flex items-center justify-between gap-6 p-4 transition-colors hover:bg-accent/30 sm:p-5">
        <Link to={`/teams/${team.slug}`} className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate text-sm font-semibold text-foreground">
            {team.name}
          </h3>
          <p className="text-sm text-muted-foreground">{team.meta}</p>
        </Link>
        <div className="flex shrink-0 items-center gap-4">
          <StackedAvatars members={resolved} />
          <StatusIcon count={resolved.length} />
          <TeamActionsMenu
            team={team}
            memberCount={resolved.length}
            onEdit={() => onEdit(team)}
            onDelete={() => onDelete(team)}
          />
        </div>
      </div>
    </li>
  );
}

export default function TeamsPage() {
  const { teams, add, update, remove } = useTeams();
  const [formOpen, setFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | undefined>(undefined);

  const openCreate = () => {
    setEditingTeam(undefined);
    setFormOpen(true);
  };

  const openEdit = (team: Team) => {
    setEditingTeam(team);
    setFormOpen(true);
  };

  const handleDelete = (team: Team) => {
    remove(team.id);
  };

  const handleSubmit = (input: { name: string; memberIds: number[] }) => {
    if (editingTeam) {
      update(editingTeam.id, input);
    } else {
      add(input);
    }
    setFormOpen(false);
  };

  return (
    <div className="grid h-screen grid-cols-[auto_1fr] bg-background text-foreground overflow-hidden transition-colors duration-300">
      <Sidebar />
      <main className="overflow-y-auto">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">团队</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                你的团队最近动态。
              </p>
            </div>
            <Button onClick={openCreate} className="shrink-0 gap-1.5">
              <Plus className="h-4 w-4" />
              新增团队
            </Button>
          </div>

          {teams.length === 0 ? (
            <Card>
              <div className="flex flex-col items-center gap-3 p-12 text-center">
                <p className="text-sm text-muted-foreground">还没有任何团队。</p>
                <Button onClick={openCreate} variant="outline" className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  新建一个团队
                </Button>
              </div>
            </Card>
          ) : (
            <Card>
              <ul className="divide-y divide-border">
                {teams.map((team) => (
                  <TeamRowItem
                    key={team.id}
                    team={team}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </ul>
            </Card>
          )}
        </div>
      </main>

      <TeamFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={editingTeam ? "edit" : "create"}
        team={editingTeam}
        existingNames={teams.map((t) => t.name)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
