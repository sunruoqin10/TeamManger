type Team = { letter: string; name: string };

const TEAMS: Team[] = [
  { letter: "H", name: "Heroicons" },
  { letter: "T", name: "Tailwind Labs" },
  { letter: "W", name: "Workcation" },
];

function TeamRow({ letter, name }: Team) {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground hover:bg-accent/50 transition-colors"
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
        {letter}
      </span>
      <span>{name}</span>
    </a>
  );
}

export function SidebarTeams() {
  return (
    <div className="mt-8">
      <div className="px-3 text-xs font-semibold text-muted-foreground">
        我的团队
      </div>
      <ul className="mt-2 space-y-0.5">
        {TEAMS.map((team) => (
          <li key={team.name}>
            <TeamRow {...team} />
          </li>
        ))}
      </ul>
    </div>
  );
}
