# AGENTS.md — TeamManger

> Repo-specific guidance for OpenCode sessions. Global rules in `~/.config/opencode/AGENTS.md` still apply (no auto-commit, no auto-start dev server, all replies in Chinese).

## Stack reality (not the Vite defaults)

- **Vite 8** + **React 19** + **TypeScript ~6.0.2** + **Tailwind 3.4** + **shadcn-ui** (slate base, CSS-variable theme)
- Linter is **`oxlint`** (`.oxlintrc.json`), not ESLint. Vite 8 template ships with oxlint + `.oxlintrc.json`; do not install `eslint`.
- Build script is `tsc -b && vite build` — `tsc -b` runs first and **will fail the build** on any TS error. `noUnusedLocals: true` is on in `tsconfig.app.json`; unused imports break the build.

## shadcn-ui CLI bug (CRITICAL)

`npx shadcn@4.10–4.12` has a workspace-detection bug when the project uses the Vite-default `src/` layout + `@/` alias. Symptom: writes files to `\@\components\ui\` (a literal `@` directory) instead of `src/components/ui/`, then errors with `Could not load the workspace config`.

Workarounds in this repo:

- **`shadcn init`**: do not run. Manually maintain `components.json`, `src/lib/utils.ts` (with `cn()`), and the `:root` / `.dark` CSS variable block in `src/index.css`.
- **`shadcn add <name>`**: temporarily set `components.json` → `aliases.components` to `"src/components"` (already done in this repo). The CLI will still write to `\@\components\ui\`; move the files to `src/components/ui/` afterwards.
- **`raw.githubusercontent.com` is blocked** in this sandbox; you cannot manually download component sources. If `shadcn add` fails, you cannot curl them either.
- **`pravatar.cc` is unreliable** in this sandbox. `SidebarUser` already has an `onError` fallback to a `data:image/svg+xml` "TC" initials circle. New avatar usage should follow the same pattern (stateful src + encoded SVG fallback).

## Auth & routing (hardcoded)

- Credentials hardcoded to `admin` / `1` in `src/components/auth-provider.tsx`. There is no API. sessionStorage key is `auth.user`.
- `RequireAuth` (`src/components/require-auth.tsx`) wraps protected routes; `LoginPage` has a `useEffect` that redirects to `/home` if already authenticated.
- Provider nesting in `src/main.tsx`: `StrictMode > AuthProvider > ThemeProvider > App`. Order matters — `AuthProvider` must be above `RequireAuth` consumers.
- Routes: `/login` (public) · `/home` · `/profile` · `/teams` (all three protected) · `*` → redirect `/login`.

## Path aliases

- Source code uses **`@/...`** everywhere (e.g. `@/components/ui/button`, `@/lib/utils`, `@/pages/home`).
- `components.json` keeps `aliases.components: "src/components"` (not `@/components`) so the `shadcn add` CLI can still find the directory. **Do not "fix" this** — re-aligning it to `@/components` re-triggers the CLI bug.

## Project layout (key files)

```
src/
├─ main.tsx                  ← StrictMode > AuthProvider > ThemeProvider > App
├─ App.tsx                   ← BrowserRouter + Routes (NO page content here)
├─ pages/
│  ├─ login.tsx              ← migrated from old App.tsx; useAuth + useNavigate
│  ├─ home.tsx               ← Sidebar + dashed/striped empty card
│  ├─ profile.tsx            ← shadcn Card stack; data is hardcoded "Margot Foster"
│  └─ teams.tsx              ← stacked list, NavLink routing from sidebar
├─ components/
│  ├─ auth-provider.tsx      ← useAuth() hook + AuthContext
│  ├─ require-auth.tsx       ← <Navigate to="/login" replace /> wrapper
│  ├─ theme-provider.tsx     ← next-themes, attribute="class" defaultTheme="system"
│  ├─ theme-toggle.tsx       ← sun/moon pill toggle (14×7 capsule, lucide)
│  ├─ logo.tsx               ← 48px gradient flame (login page top)
│  ├─ wave-logo.tsx          ← 124×24 SVG gradient wave (sidebar top)
│  ├─ sidebar.tsx            ← shell; <WaveLogo/><ThemeToggle/> + <SidebarNav/><SidebarTeams/> + <SidebarUser/>
│  ├─ sidebar-nav.tsx        ← 6 items; routed items use NavLink with `end`; non-routed items are static `<a href="#">` with preventDefault
│  ├─ sidebar-teams.tsx      ← hardcoded H/T/W rows in Chinese
│  ├─ sidebar-user.tsx       ← Tom Cook Link to /profile + Logout button (logout redirects via RequireAuth automatically, no navigate() needed)
│  └─ ui/                    ← shadcn components (button/input/label/checkbox/separator/card/badge/avatar). DO NOT add `noUnusedLocals` issues here.
├─ lib/utils.ts              ← `cn()` helper from shadcn
└─ index.css                 ← Tailwind 3 layers + `:root`/`.dark` shadcn CSS variables
```

## Commands

- `npm run dev` — Vite dev server, port 5173. **Do not auto-start.** User starts manually.
- `npm run build` — `tsc -b && vite build`. Use this to verify any source change.
- `npm run lint` — `oxlint`. Fast, no setup needed.
- `npm run preview` — Vite preview, port 4173. **Do not auto-start.**

## Known lint output (not real issues)

`npm run lint` will report **2 warnings, 0 errors**:

1. `src/components/auth-provider.tsx` — `useAuth` exported alongside the Provider. False positive: React Context requires exporting the hook.
2. `src/components/ui/button.tsx` — `buttonVariants` exported alongside `Button`. False positive: shadcn's standard cva pattern.

Do not try to silence these (e.g. by splitting files). Adding `eslint-disable` for an unrelated linter does nothing.

## shadcn component set in use

`button`, `input`, `label`, `checkbox`, `separator` (from the original init), plus `card`, `badge`, `avatar` (added by hand later). If you need another shadcn component, see the "shadcn-ui CLI bug" section above — do not just run `shadcn add` and assume it works.

## Git

- Remote: `https://github.com/sunruoqin10/TeamManger.git` (HTTPS). User's global git config has a gitee noreply email, which is what shows on the commit author.
- Default branch: `main`. Initial commit hash on first push: `d1e725c`.
- Per global AGENTS.md, do not auto-commit. User has overridden this once explicitly — treat that as a one-time exception unless told otherwise.
- `.gitignore` already covers `node_modules`, `dist`, editor cruft. No need to extend.

## What is NOT in this repo

- No test framework (no Vitest / Jest / Playwright). Verification is `tsc -b` + `oxlint` + manual `npm run preview`.
- No CI / pre-commit / lefthook / husky.
- No `.env` files, no API base URL config. Auth is fully client-side hardcoded.
- No i18n setup. All UI is Chinese except brand names (`GitHub`, `Tom Cook`, `Heroicons`, `Tailwind Labs`, `Workcation`).
- No router-level code splitting (every page is in the same chunk).
