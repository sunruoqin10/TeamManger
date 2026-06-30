# Home / Dashboard 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有 shadcn 工程上加登录鉴权（admin / 1 硬编码）+ 一个新的 home/dashboard 页面（按截图复刻 sidebar + 空状态卡）。

**Architecture:** 用 `react-router-dom` 做路由，`AuthProvider` (Context + sessionStorage) 包在 `ThemeProvider` 外层做鉴权。现有 `App.tsx` 的登录表单拆到 `src/pages/LoginPage.tsx`，新增 `src/pages/HomePage.tsx` 渲染 sidebar + 空状态卡。Sidebar 由 `WaveLogo` / `SidebarNav` (含内联 NavItem) / `SidebarTeams` (含内联 TeamRow) / `SidebarUser` 四个组件拼装。

**Tech Stack:** 现有 Vite 8 + React 19 + TypeScript + Tailwind 3.4 + shadcn-ui + lucide-react + next-themes。**新增** `react-router-dom@^7`。

**前置约束（来自 AGENTS.md，需严格执行）：**
- 当前**不是 git 仓库**，所有任务**不包含 commit 步骤**
- **不要自动 `npm run dev`** 拉起 dev server，验证只跑 `npm run build` + `npm run lint`
- 任何长驻进程命令不能执行
- 回答、计划、文件内说明**全部中文**

**参考文档：** `docs/superpowers/specs/2026-06-30-home-dashboard-design.md`

---

## 文件结构（最终态，新增/修改的部分）

```
src/
├─ App.tsx                       ← 改为纯路由容器
├─ main.tsx                      ← 套 AuthProvider > ThemeProvider
├─ components/
│  ├─ auth-provider.tsx          ← 新
│  ├─ require-auth.tsx           ← 新
│  ├─ wave-logo.tsx              ← 新
│  ├─ sidebar.tsx                ← 新
│  ├─ sidebar-nav.tsx            ← 新（含内联 NavItem）
│  ├─ sidebar-teams.tsx          ← 新（含内联 TeamRow）
│  └─ sidebar-user.tsx           ← 新
├─ pages/
│  ├─ login.tsx                  ← 新（原 App.tsx 登录表单迁过来 + form state + 错误提示）
│  └─ home.tsx                   ← 新（sidebar + 空状态卡）
└─ lib/utils.ts                  ← 已有
```

---

## Task 1：装 react-router-dom

**Files:**
- Update: `package.json` / `package-lock.json`

- [ ] **Step 1：装包**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm install react-router-dom
```

预期：成功。`react-router-dom` v7.x。

- [ ] **Step 2：验证**

```powershell
Get-Content -LiteralPath "C:\dataworkspace\tailwindcss\package.json" | Select-String "react-router"
```

预期：看到 `"react-router-dom": "^7.x.x"` 在 `dependencies` 段。

---

## Task 2：写 `src/components/auth-provider.tsx`

**Files:**
- Create: `src/components/auth-provider.tsx`

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
import { createContext, useContext, useState, type ReactNode } from "react";

const VALID_CREDENTIALS = { userId: "admin", password: "1" } as const;

type User = { userId: string; displayName: string };

type AuthState =
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: User };

type AuthContextValue = {
  state: AuthState;
  login: (
    userId: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "auth.user";

function readPersistedUser(): AuthState {
  if (typeof window === "undefined") {
    return { status: "unauthenticated" };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { status: "unauthenticated" };
    const user = JSON.parse(raw) as User;
    if (!user || typeof user.userId !== "string") {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return { status: "unauthenticated" };
    }
    return { status: "authenticated", user };
  } catch {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return { status: "unauthenticated" };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(readPersistedUser);

  const login: AuthContextValue["login"] = async (userId, password) => {
    if (
      userId === VALID_CREDENTIALS.userId &&
      password === VALID_CREDENTIALS.password
    ) {
      const user: User = { userId, displayName: userId };
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } catch {
        // ignore quota / privacy mode errors
      }
      setState({ status: "authenticated", user });
      return { ok: true };
    }
    return { ok: false, error: "用户ID 或密码错误" };
  };

  const logout: AuthContextValue["logout"] = () => {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({ status: "unauthenticated" });
  };

  return (
    <AuthContext.Provider value={{ state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within <AuthProvider>");
  }
  return ctx;
}
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功（auth-provider 当前未被 import，但 tsc 仍校验）。

---

## Task 3：写 `src/components/require-auth.tsx`

**Files:**
- Create: `src/components/require-auth.tsx`

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  if (state.status !== "authenticated") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。

---

## Task 4：写 `src/components/wave-logo.tsx`

**Files:**
- Create: `src/components/wave-logo.tsx`

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
export function WaveLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 124 24"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Wave logo"
    >
      <defs>
        <linearGradient
          id="wave-grad"
          x1="0"
          y1="0"
          x2="124"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#818CF8" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <path
        d="M2 12 Q 12 2 22 12 T 42 12 T 62 12 T 82 12 T 102 12 T 122 12"
        fill="none"
        stroke="url(#wave-grad)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。

---

## Task 5：写 `src/components/sidebar-nav.tsx`（含内联 NavItem）

**Files:**
- Create: `src/components/sidebar-nav.tsx`

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
import {
  CalendarDays,
  FileText,
  Folder,
  Home,
  PieChart,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItemDef = {
  name: string;
  icon: LucideIcon;
  active: boolean;
};

const ITEMS: NavItemDef[] = [
  { name: "Dashboard", icon: Home, active: true },
  { name: "Team", icon: Users, active: false },
  { name: "Projects", icon: Folder, active: false },
  { name: "Calendar", icon: CalendarDays, active: false },
  { name: "Documents", icon: FileText, active: false },
  { name: "Reports", icon: PieChart, active: false },
];

function NavItem({ name, icon: Icon, active }: NavItemDef) {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
      )}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{name}</span>
    </a>
  );
}

export function SidebarNav() {
  return (
    <ul className="space-y-0.5">
      {ITEMS.map((item) => (
        <li key={item.name}>
          <NavItem {...item} />
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。

---

## Task 6：写 `src/components/sidebar-teams.tsx`（含内联 TeamRow）

**Files:**
- Create: `src/components/sidebar-teams.tsx`

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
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
        Your teams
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
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。


---

## Task 7：写 `src/components/sidebar-user.tsx`

**Files:**
- Create: `src/components/sidebar-user.tsx`

> pravatar.cc 头像在沙盒里可能不通，所以加 `onError` 切到本地 SVG fallback（"TC" 字母灰底圆）。

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
import { useState, type SyntheticEvent } from "react";

const REMOTE_AVATAR = "https://i.pravatar.cc/64?img=12";

// 本地 SVG fallback：一个灰底 + 白色 "TC" 文字的圆形
// 编码后的 data URL
const FALLBACK_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
      `<circle cx="32" cy="32" r="32" fill="#94a3b8"/>` +
      `<text x="32" y="40" text-anchor="middle" fill="white" ` +
      `font-family="system-ui, sans-serif" font-size="24" font-weight="600">TC</text>` +
      `</svg>`
  );

export function SidebarUser() {
  const [src, setSrc] = useState(REMOTE_AVATAR);

  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      className="flex items-center gap-3 border-t border-border p-4 hover:bg-accent/50 transition-colors"
    >
      <img
        src={src}
        alt="Tom Cook 头像"
        className="h-9 w-9 rounded-full bg-muted object-cover"
        loading="lazy"
        onError={(e: SyntheticEvent<HTMLImageElement>) => {
          if (e.currentTarget.src !== FALLBACK_AVATAR) {
            setSrc(FALLBACK_AVATAR);
          }
        }}
      />
      <span className="text-sm font-semibold text-foreground">Tom Cook</span>
    </a>
  );
}
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。

---

## Task 8：写 `src/components/sidebar.tsx`

**Files:**
- Create: `src/components/sidebar.tsx`

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
import { WaveLogo } from "@/components/wave-logo";
import { SidebarNav } from "@/components/sidebar-nav";
import { SidebarTeams } from "@/components/sidebar-teams";
import { SidebarUser } from "@/components/sidebar-user";

export function Sidebar() {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-border bg-background">
      <div className="px-4 py-5">
        <WaveLogo className="h-8 w-auto" />
      </div>

      <nav className="flex-1 overflow-y-auto px-3" aria-label="主导航">
        <SidebarNav />
        <SidebarTeams />
      </nav>

      <SidebarUser />
    </aside>
  );
}
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。

---

## Task 9：写 `src/pages/login.tsx`

**Files:**
- Create: `src/pages/login.tsx`

> 从现有 `src/App.tsx` 把登录表单迁过来，加：受控 state、错误提示、已登录自动跳 `/home`。

- [ ] **Step 1：先用 `read` 工具读 `C:\dataworkspace\tailwindcss\src\App.tsx`，把现有完整内容记下来**

（下面的 Step 2 用 `write` 工具**整体覆盖**新版的 login.tsx，新版包含原表单 + 新增 form state + 错误提示 + 跳转。**不要**复制粘贴错位。）

- [ ] **Step 2：用 `write` 工具创建 `C:\dataworkspace\tailwindcss\src\pages\login.tsx`，内容：**

```tsx
import {
  type FormEvent,
  useEffect,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/components/auth-provider";

export default function LoginPage() {
  const { state, login } = useAuth();
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (state.status === "authenticated") {
      navigate("/home", { replace: true });
    }
  }, [state.status, navigate]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await login(userId, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-foreground overflow-hidden transition-colors duration-300">
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:p-16 relative overflow-hidden transition-colors duration-300">
        <div className="w-full max-w-md relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex items-center justify-between mb-12">
            <Logo className="w-12 h-12" />
            <ThemeToggle />
          </div>

          <h1 className="text-3xl lg:text-4xl font-bold mb-3 tracking-tight">
            登录您的账户
          </h1>
          <p className="text-muted-foreground mb-10 text-sm lg:text-base">
            不是会员？
            <a
              href="#"
              className="ml-1 text-primary hover:opacity-80 font-medium transition-colors duration-200"
            >
              开始14天免费试用
            </a>
          </p>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <form className="space-y-6" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">用户ID</Label>
              <Input
                id="email"
                name="userId"
                type="text"
                placeholder="请输入用户ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="请输入密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <div className="flex items-center justify-between text-sm pt-1">
              <div className="flex items-center">
                <Checkbox id="remember" />
                <Label
                  htmlFor="remember"
                  className="ml-2 text-muted-foreground cursor-pointer"
                >
                  记住我
                </Label>
              </div>
              <a
                href="#"
                className="text-primary hover:opacity-80 font-medium transition-colors duration-200"
              >
                忘记密码了吗?
              </a>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transform hover:-translate-y-0.5 active:translate-y-0"
            >
              登录
            </Button>
          </form>

          <div className="flex items-center my-8">
            <Separator className="flex-1" />
            <span className="px-4 text-sm text-muted-foreground">或者继续</span>
            <Separator className="flex-1" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button variant="outline" className="gap-2 py-3 border-input" type="button">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              谷歌
            </Button>
            <Button variant="outline" className="gap-2 py-3 border-input" type="button">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              使用 GitHub 登录
            </Button>
          </div>
        </div>
      </div>

      <div
        className="hidden lg:block lg:w-1/2 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/login.avif')" }}
      />
    </div>
  );
}
```

- [ ] **Step 3：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。LoginPage 当前仍未被 import（App.tsx 还在用旧版），但 tsc 应通过。

---

## Task 10：写 `src/pages/home.tsx`

**Files:**
- Create: `src/pages/home.tsx`

- [ ] **Step 1：用 `write` 工具创建文件，内容：**

```tsx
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
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。

---

## Task 11：把 `src/App.tsx` 改成纯路由容器

**Files:**
- Modify: `src/App.tsx`（整体覆盖）

- [ ] **Step 1：用 `write` 工具**整体覆盖** `C:\dataworkspace\tailwindcss\src\App.tsx`，内容：**

```tsx
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { RequireAuth } from "@/components/require-auth";
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/home"
          element={
            <RequireAuth>
              <HomePage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```

- [ ] **Step 2：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。整个路由链（AuthProvider 已经在 main.tsx 里包好、ThemeProvider 也在）应编译通过。

---

## Task 12：把 `src/main.tsx` 包上 AuthProvider

**Files:**
- Modify: `src/main.tsx`（整体覆盖）

- [ ] **Step 1：先用 `read` 工具读 `C:\dataworkspace\tailwindcss\src\main.tsx`**

预期看到：

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/App";
import { ThemeProvider } from "@/components/theme-provider";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <App />
    </ThemeProvider>
  </StrictMode>
);
```

- [ ] **Step 2：用 `write` 工具**整体覆盖**为：**

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/App";
import { AuthProvider } from "@/components/auth-provider";
import { ThemeProvider } from "@/components/theme-provider";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <App />
      </ThemeProvider>
    </AuthProvider>
  </StrictMode>
);
```

- [ ] **Step 3：跑 build 验证**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。整条调用链（AuthProvider → ThemeProvider → BrowserRouter → Routes → LoginPage / HomePage）全部接入。

---

## Task 13：最终验证

- [ ] **Step 1：跑 build**

```powershell
Set-Location "C:\dataworkspace\tailwindcss"
npm run build
```

预期：成功。`dist/` 重新生成。

- [ ] **Step 2：跑 lint**

```powershell
npm run lint
```

预期：无 error（之前的 1 个 warning `buttonVariants` 还会保留，shadcn 标准模式）。

- [ ] **Step 3：核对自检清单**

```powershell
# 新文件
Get-ChildItem -LiteralPath "C:\dataworkspace\tailwindcss\src\components" -Recurse -File | Select-Object FullName
Get-ChildItem -LiteralPath "C:\dataworkspace\tailwindcss\src\pages" -File | Select-Object FullName

# 旧 App.tsx 应只剩路由代码（约 30 行）
Get-Content -LiteralPath "C:\dataworkspace\tailwindcss\src\App.tsx"

# 旧 main.tsx 应已包 AuthProvider
Get-Content -LiteralPath "C:\dataworkspace\tailwindcss\src\main.tsx"
```

预期：
- `src/components/{auth-provider,require-auth,wave-logo,sidebar,sidebar-nav,sidebar-teams,sidebar-user}.tsx` 都存在
- `src/pages/{login,home}.tsx` 都存在
- `App.tsx` 是路由容器（不再是登录表单）
- `main.tsx` 已包 AuthProvider

- [ ] **Step 4：人工起 preview server 验收（**用户手动操作**）**

```powershell
npm run preview
```

> 不要在此会话中执行 `npm run dev` 或 `npm run preview`，由用户手动起。

预期：浏览器访问 `http://localhost:4173/`：
- 自动跳 `/login`，看到登录页（带用户ID 字段、错误提示位、主题切换按钮）
- 输错的 userId / password → 表单顶部红色错误提示
- 输 `admin` / `1` → 跳 `/home`
- `/home` 看到 sidebar（蓝色波浪 logo、6 个导航项 Dashboard 高亮、Your teams 3 行、Tom Cook 头像 + 名字）+ 右侧空状态卡（虚线 + 斜纹）
- 切主题 → 颜色都跟着切
- 在 `/home` 刷新 → 仍能正常进 home
- 在 `/home` 地址栏改 `/login` → 自动跳回 `/home`
- 在 `/home` 删 sessionStorage 然后刷新 → 跳回 `/login`

---

## 自检清单（执行时一并核对）

- [ ] `package.json` 多了 `react-router-dom`
- [ ] `src/components/auth-provider.tsx` 创建，硬编码 `admin` / `1`
- [ ] `src/components/require-auth.tsx` 创建，未登录跳 `/login`
- [ ] `src/components/wave-logo.tsx` 创建
- [ ] `src/components/sidebar-nav.tsx` 创建（6 项，Dashboard active）
- [ ] `src/components/sidebar-teams.tsx` 创建（3 项）
- [ ] `src/components/sidebar-user.tsx` 创建（pravatar + SVG fallback）
- [ ] `src/components/sidebar.tsx` 创建（壳子）
- [ ] `src/pages/login.tsx` 创建（迁移原 App.tsx 表单 + form state + 错误提示 + 跳转）
- [ ] `src/pages/home.tsx` 创建（sidebar + 空状态卡）
- [ ] `src/App.tsx` 改为纯路由容器
- [ ] `src/main.tsx` 包上 AuthProvider
- [ ] `npm run build` 成功
- [ ] `npm run lint` 无 error
- [ ] 没有 dev server 被自动启动
