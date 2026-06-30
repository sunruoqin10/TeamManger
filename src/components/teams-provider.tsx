import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

import { INITIAL_TEAMS, type Team } from "@/data/teams";

const STORAGE_KEY = "teams.data";
const STORAGE_VERSION = 1;

type PersistedShape = {
  version: number;
  teams: Team[];
};

type TeamInput = {
  name: string;
  memberIds: number[];
};

type TeamsContextValue = {
  teams: Team[];
  add: (input: TeamInput) => Team;
  update: (id: number, input: TeamInput) => void;
  remove: (id: number) => void;
};

const TeamsContext = createContext<TeamsContextValue | null>(null);

function readPersisted(): Team[] {
  if (typeof window === "undefined") return INITIAL_TEAMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_TEAMS;
    const parsed = JSON.parse(raw) as PersistedShape;
    if (parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.teams)) {
      return INITIAL_TEAMS;
    }
    return parsed.teams;
  } catch {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    return INITIAL_TEAMS;
  }
}

function writePersisted(teams: Team[]) {
  if (typeof window === "undefined") return;
  try {
    const payload: PersistedShape = { version: STORAGE_VERSION, teams };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota / privacy mode
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9一-龥]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function TeamsProvider({ children }: { children: ReactNode }) {
  const [teams, setTeams] = useState<Team[]>(readPersisted);

  const commit = useCallback((next: Team[]) => {
    setTeams(next);
    writePersisted(next);
  }, []);

  const add = useCallback<TeamsContextValue["add"]>(
    (input) => {
      const trimmed = input.name.trim();
      const baseSlug = slugify(trimmed) || `team-${Date.now()}`;
      let slug = baseSlug;
      let suffix = 2;
      while (teams.some((t) => t.slug === slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      const id = teams.length === 0 ? 1 : Math.max(...teams.map((t) => t.id)) + 1;
      const team: Team = {
        id,
        slug,
        name: trimmed,
        meta: "刚刚",
        memberIds: [...input.memberIds],
      };
      commit([...teams, team]);
      return team;
    },
    [teams, commit]
  );

  const update = useCallback<TeamsContextValue["update"]>(
    (id, input) => {
      const trimmed = input.name.trim();
      commit(
        teams.map((t) =>
          t.id === id
            ? { ...t, name: trimmed, memberIds: [...input.memberIds] }
            : t
        )
      );
    },
    [teams, commit]
  );

  const remove = useCallback<TeamsContextValue["remove"]>(
    (id) => {
      commit(teams.filter((t) => t.id !== id));
    },
    [teams, commit]
  );

  return (
    <TeamsContext.Provider value={{ teams, add, update, remove }}>
      {children}
    </TeamsContext.Provider>
  );
}

export function useTeams(): TeamsContextValue {
  const ctx = useContext(TeamsContext);
  if (!ctx) {
    throw new Error("useTeams must be used within <TeamsProvider>");
  }
  return ctx;
}
