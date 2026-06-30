export const COLORS = [
  "bg-rose-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-cyan-500",
  "bg-orange-500",
] as const;

export type TeamMember = {
  id: number;
  name: string;
  email: string;
  initials: string;
  color: string;
  role: string;
  lastSeen: string;
  online: boolean;
};

export const MEMBERS_POOL: TeamMember[] = [
  { id: 1, name: "莱斯利·亚历山大", email: "leslie.alexander@example.com", initials: "LA", color: COLORS[0], role: "联合创始人 / 首席执行官", lastSeen: "3小时前", online: false },
  { id: 2, name: "迈克尔·福斯特",   email: "michael.foster@example.com",  initials: "MF", color: COLORS[1], role: "联合创始人 / 首席技术官", lastSeen: "3小时前", online: false },
  { id: 3, name: "德里斯·文森特",   email: "dries.vincent@example.com",    initials: "DV", color: COLORS[2], role: "商业关系",                 lastSeen: "",        online: true  },
  { id: 4, name: "林赛·沃尔顿",     email: "lindsay.walton@example.com",  initials: "LW", color: COLORS[3], role: "前端开发者",               lastSeen: "3小时前", online: false },
  { id: 5, name: "考特尼·亨利",     email: "courtney.henry@example.com",  initials: "CH", color: COLORS[4], role: "设计师",                   lastSeen: "3小时前", online: false },
  { id: 6, name: "汤姆·库克",       email: "tom.cook@example.com",         initials: "TC", color: COLORS[5], role: "产品总监",                 lastSeen: "",        online: true  },
];

export type Team = {
  id: number;
  slug: string;
  name: string;
  meta: string;
  memberIds: number[];
};

export const INITIAL_TEAMS: Team[] = [
  { id: 1, slug: "heroicons",     name: "Heroicons",     meta: "更新于 2天前", memberIds: [1, 2, 3, 4, 5, 6] },
  { id: 2, slug: "tailwind-labs", name: "Tailwind Labs", meta: "更新于 2天前", memberIds: [1, 2, 3, 4, 5, 6] },
  { id: 3, slug: "workcation",    name: "Workcation",    meta: "更新于 3天前", memberIds: [1, 2, 3, 4, 5, 6] },
];

export function resolveMembers(team: Team): TeamMember[] {
  return team.memberIds
    .map((id) => MEMBERS_POOL.find((m) => m.id === id))
    .filter((m): m is TeamMember => Boolean(m));
}
