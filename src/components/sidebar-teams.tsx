import { Link } from "react-router-dom";

import { useTeams } from "@/components/teams-provider";

function TeamInitial({ name }: { name: string }) {
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
      {letter}
    </span>
  );
}

function TeamRow({ slug, name }: { slug: string; name: string }) {
  return (
    <Link
      to={`/teams/${slug}`}
      className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent/50"
    >
      <TeamInitial name={name} />
      <span className="truncate">{name}</span>
    </Link>
  );
}

export function SidebarTeams() {
  const { teams } = useTeams();

  return (
    <div className="mt-8">
      <div className="px-3 text-xs font-semibold text-muted-foreground">
        我的团队
      </div>
      {teams.length === 0 ? (
        <p className="mt-2 px-3 text-xs text-muted-foreground">暂无团队</p>
      ) : (
        <ul className="mt-2 space-y-0.5">
          {teams.map((team) => (
            <li key={team.id}>
              <TeamRow slug={team.slug} name={team.name} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
